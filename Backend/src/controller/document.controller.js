import { isValidObjectId } from "../utils/validation.js";
import documentModel from "../model/document.model.js";
import {
  deleteFile,
  getSignedDocumentUrl,
  uploadFile,
} from "../service/storage.service.js";
import { extractPdfText } from "../service/pdf-parse.service.js";
import { indexDocumentText } from "../service/rag.service.js";
import { answerPaperQuestion } from "../service/paper-question.service.js";
import { validatePdfUpload } from "../service/pdf-validation.service.js";
import {
  processCleanupTask,
  queueCleanupTask,
} from "../service/resource-cleanup.service.js";

// 1. Upload a research paper
export async function uploadController(req, res) {
  const { title } = req.body || {};
  const file = req.file;
  const pdfValidationError = validatePdfUpload(file);
  if (pdfValidationError) {
    return res.status(pdfValidationError.status).json({
      success: false,
      message: pdfValidationError.message,
    });
  }

  if (typeof title !== "string" || !title.trim() || title.trim().length > 200) {
    return res.status(400).json({
      success: false,
      message: "Document title must contain 1-200 characters.",
    });
  }

  try {
    await extractPdfText(file.buffer);
  } catch {
    return res.status(400).json({
      success: false,
      message: "The PDF is malformed or contains no extractable text.",
    });
  }

  try {
    const userId = req.user.id;

    const uploadedFile = await uploadFile(
      file.buffer,
      file.originalname
    );

    if (!uploadedFile?.url || !uploadedFile?.fileId || !uploadedFile?.filePath) {
      throw new Error("ImageKit did not return a file URL");
    }

    let document;
    try {
      document = await documentModel.create({
        user: userId,
        title: title.trim(),
        fileUrl: uploadedFile.url,
        fileId: uploadedFile.fileId,
        filePath: uploadedFile.filePath,
        ingestionStatus: "uploaded",
      });
    } catch (error) {
      try {
        await deleteFile(uploadedFile.fileId);
      } catch (cleanupError) {
        try {
          const task = await queueCleanupTask({
            dedupeKey: `orphan-file:${uploadedFile.fileId}`,
            type: "orphan-file",
            fileId: uploadedFile.fileId,
            cleanupFile: true,
          });
          await processCleanupTask(task._id);
        } catch (queueError) {
          console.error(
            "Could not queue orphaned file cleanup:",
            queueError.name || "Error",
            queueError.code,
          );
        }
        console.error(
          "Uploaded file cleanup failed:",
          cleanupError.name || "Error",
          cleanupError.code,
        );
      }
      throw error;
    }

    return res.status(201).json({
      success: true,
      message: "Document uploaded successfully",
      document: {
        _id: document._id,
        title: document.title,
        createdAt: document.createdAt,
        ingestionStatus: document.ingestionStatus,
      },
    });
  } catch (error) {
    console.error(
      "Document upload error:",
      error.name || "Error",
      error.code,
    );

    return res.status(500).json({
      success: false,
      message: "Failed to upload document",
    });
  }
}

// 2. Extract PDF text and index it in Pinecone
export async function extractDocumentText(req, res) {
  let document;
  try {
    const { documentId } = req.params;
    const userId = req.user.id;

    if (!isValidObjectId(documentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID",
      });
    }

    document = await documentModel.findOne({
      _id: documentId,
      user: userId,
      deletionStatus: { $ne: "pending" },
    });

    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    if (document.ingestionStatus === "completed") {
      return res.status(200).json({
        success: true,
        message: "Document is already processed.",
        documentId: document._id,
        ingestionStatus: "completed",
      });
    }

    const processingDocument = await documentModel.findOneAndUpdate(
      {
        _id: documentId,
        user: userId,
        deletionStatus: { $ne: "pending" },
        ingestionStatus: { $nin: ["extracting", "indexing"] },
      },
      {
        $set: { ingestionStatus: "extracting", ingestionError: null },
      },
      { new: true },
    );

    if (!processingDocument) {
      return res.status(409).json({
        success: false,
        message: "Document processing is already in progress.",
      });
    }

    const signedUrl = getSignedDocumentUrl(processingDocument);
    const response = await fetch(signedUrl);

    if (!response.ok) {
      throw new Error("Failed to download PDF from ImageKit");
    }

    const arrayBuffer = await response.arrayBuffer();
    const pdfBuffer = Buffer.from(arrayBuffer);

    const extractedText = await extractPdfText(pdfBuffer);
    await documentModel.updateOne(
      { _id: documentId, user: userId },
      { $set: { ingestionStatus: "indexing" } },
    );

    const indexingResult = await indexDocumentText(
      extractedText,
      document._id.toString(),
      userId.toString()
    );

    await documentModel.updateOne(
      { _id: documentId, user: userId },
      { $set: { ingestionStatus: "completed", ingestionError: null } },
    );

    return res.status(200).json({
      success: true,
      message: "PDF extracted and indexed successfully",
      documentId: document._id,
      ingestionStatus: "completed",
      indexing: indexingResult,
      textLength: extractedText.length,
    });
  } catch (error) {
    if (document) {
      await documentModel.updateOne(
        { _id: document._id, user: req.user.id },
        {
          $set: {
            ingestionStatus: "failed",
            ingestionError: "Processing failed. Retry this document.",
          },
        },
      );
    }
    console.error(
      "Document extraction/indexing error:",
      error.name || "Error",
      error.code,
    );

    return res.status(502).json({
      success: false,
      message: "Failed to process the PDF. You can retry processing.",
    });
  }
}

export async function getDocumentFileAccessController(req, res) {
  try {
    const { documentId } = req.params;
    if (!isValidObjectId(documentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID",
      });
    }

    const document = await documentModel.findOne({
      _id: documentId,
      user: req.user.id,
      deletionStatus: { $ne: "pending" },
    });

    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    res.set("Cache-Control", "no-store");
    return res.status(200).json({
      success: true,
      url: getSignedDocumentUrl(document),
      expiresIn: 300,
    });
  } catch (error) {
    console.error(
      "Document access URL error:",
      error.name || "Error",
      error.code,
    );
    return res.status(502).json({
      success: false,
      message: "Unable to provide secure access to this document.",
    });
  }
}

export async function deleteDocumentController(req, res) {
  const { documentId } = req.params;
  const userId = req.user.id;

  if (!isValidObjectId(documentId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid document ID",
    });
  }

  try {
    const document = await documentModel.findOne({
      _id: documentId,
      user: userId,
    });

    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    if (!document.fileId) {
      return res.status(409).json({
        success: false,
        message:
          "This legacy file needs a storage identifier migration before it can be safely deleted.",
      });
    }

    if (document.deletionStatus === "pending") {
      return res.status(202).json({
        success: true,
        cleanupPending: true,
        message: "Document deletion is already queued.",
      });
    }

    if (
      ["extracting", "indexing"].includes(document.ingestionStatus) ||
      document.reviewGenerationStatus === "pending"
    ) {
      return res.status(409).json({
        success: false,
        message: "Wait for document processing to finish before deleting it.",
      });
    }

    const markedDocument = await documentModel.findOneAndUpdate(
      {
        _id: documentId,
        user: userId,
        deletionStatus: { $ne: "pending" },
        ingestionStatus: { $nin: ["extracting", "indexing"] },
        reviewGenerationStatus: { $ne: "pending" },
      },
      { $set: { deletionStatus: "pending" } },
      { new: true },
    );

    if (!markedDocument) {
      const currentDocument = await documentModel.findOne({
        _id: documentId,
        user: userId,
      });

      if (currentDocument?.deletionStatus === "pending") {
        return res.status(202).json({
          success: true,
          cleanupPending: true,
          message: "Document deletion is already queued.",
        });
      }

      return res.status(409).json({
        success: false,
        message: "Wait for document processing to finish before deleting it.",
      });
    }

    const task = await queueCleanupTask({
      dedupeKey: `document:${documentId}:${userId}`,
      type: "document",
      documentId: documentId.toString(),
      userId: userId.toString(),
      fileId: markedDocument.fileId,
      cleanupFile: true,
      cleanupVectors: true,
    });

    const cleaned = await processCleanupTask(task._id);
    if (cleaned) {
      return res.status(200).json({
        success: true,
        cleanupPending: false,
        message: "Document and associated resources were deleted.",
      });
    }

    return res.status(202).json({
      success: true,
      cleanupPending: true,
      message:
        "Document deletion is recorded; external cleanup will be retried.",
    });
  } catch (error) {
    console.error("Document deletion error:", error.name || "Error", error.code);
    return res.status(500).json({
      success: false,
      message: "Unable to complete document deletion.",
    });
  }
}

// 3. Ask a question about a research paper
export async function answerQuestionController(req, res) {
  try {
    const { documentId } = req.params;
    const question =
      req.body && typeof req.body === "object" ? req.body.question : undefined;
    const userId = req.user.id;

    if (!isValidObjectId(documentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID",
      });
    }

    if (
      typeof question !== "string" ||
      !question.trim() ||
      question.trim().length > 4000
    ) {
      return res.status(400).json({
        success: false,
        message: "Question must contain 1-4000 characters.",
      });
    }

    const document = await documentModel.findOne({
      _id: documentId,
      user: userId,
      deletionStatus: { $ne: "pending" },
    });

    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    if (document.ingestionStatus !== "completed") {
      return res.status(409).json({
        success: false,
        message: "Document processing must finish before asking questions.",
      });
    }

    const result = await answerPaperQuestion(
      question.trim(),
      document._id.toString(),
      userId.toString()
    );

    return res.status(200).json({
      success: true,
      message: "Question answered successfully",
      documentId: document._id,
      question: question.trim(),
      answer: result.answer,
      sources: result.sources,
    });
  } catch (error) {
    console.error("Answer question error:", error.name || "Error", error.code);

    const noContext = error.code === "NO_RELEVANT_CONTENT";
    return res.status(noContext ? 422 : 502).json({
      success: false,
      message: noContext
        ? "No relevant indexed content was found for this question."
        : "Unable to answer this question right now.",
    });
  }
}


export const getUserDocumentsController = async (req, res) => {
  try {
    const documents = await documentModel.find({
      user: req.user.id,
      deletionStatus: { $ne: "pending" },
    })
      .select("title createdAt ingestionStatus ingestionError")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      message: "Documents fetched successfully",
      documents
    });

  } catch (error) {
    console.error("Get documents error:", error.name || "Error", error.code);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch documents"
    });
  }
};

