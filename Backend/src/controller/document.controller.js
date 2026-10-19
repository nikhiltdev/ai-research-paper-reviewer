import mongoose from "mongoose"
import documentModel from "../model/document.model.js";
import { uploadFile } from "../service/storage.service.js";
import { extractPdfText } from "../service/pdf-parse.service.js";
import { indexDocumentText } from "../service/rag.service.js";
import { answerPaperQuestion } from "../service/paper-question.service.js";

// 1. Upload a research paper
export async function uploadController(req, res) {
  try {
    const { title } = req.body;
    const userId = req.user.id;
    const file = req.file;

    if (typeof title !== "string" || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "Document title is required",
      });
    }

    if (!file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a PDF file",
      });
    }

    const uploadedFile = await uploadFile(
      file.buffer,
      file.originalname
    );

    if (!uploadedFile?.url) {
      throw new Error("ImageKit did not return a file URL");
    }

    const document = await documentModel.create({
      user: userId,
      title: title.trim(),
      fileUrl: uploadedFile.url,
    });

    return res.status(201).json({
      success: true,
      message: "Document uploaded successfully",
      document,
    });
  } catch (error) {
    console.error("Document upload error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to upload document",
    });
  }
}

// 2. Extract PDF text and index it in Pinecone
export async function extractDocumentText(req, res) {
  try {
    const { documentId } = req.params;
    const userId = req.user.id;

    if (!mongoose.isValidObjectId(documentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID",
      });
    }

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

    const response = await fetch(document.fileUrl);

    if (!response.ok) {
      throw new Error("Failed to download PDF from ImageKit");
    }

    const arrayBuffer = await response.arrayBuffer();
    const pdfBuffer = Buffer.from(arrayBuffer);

    const extractedText = await extractPdfText(pdfBuffer);

    const indexingResult = await indexDocumentText(
      extractedText,
      document._id.toString(),
      userId.toString()
    );

    return res.status(200).json({
      success: true,
      message: "PDF extracted and indexed successfully",
      documentId: document._id,
      indexing: indexingResult,
      textLength: extractedText.length,
    });
  } catch (error) {
    console.error("Document extraction/indexing error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to extract or index PDF",
    });
  }
}

// 3. Ask a question about a research paper
export async function answerQuestionController(req, res) {
  try {
    const { documentId } = req.params;
    const { question } = req.body;
    const userId = req.user.id;

    if (!mongoose.isValidObjectId(documentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID",
      });
    }

    if (typeof question !== "string" || !question.trim()) {
      return res.status(400).json({
        success: false,
        message: "Question is required",
      });
    }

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
    console.error("Answer question error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to answer question",
    });
  }
}

