import express from "express";
import multer from "multer";
import {
  uploadController,
  extractDocumentText,
  answerQuestionController,
  getUserDocumentsController,
  getDocumentFileAccessController,
  deleteDocumentController,
} from "../controller/document.controller.js";

import { authMiddleware } from "../middleware/auth.middleware.js";
import { rateLimit } from "express-rate-limit";
import {
  MAX_PDF_SIZE_BYTES,
  validatePdfMetadata,
} from "../service/pdf-validation.service.js";

const documentRouter = express.Router();
const questionLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler(_req, res) {
    return res.status(429).json({
      success: false,
      message: "Question limit reached. Try again later.",
    });
  },
});
const processingLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler(_req, res) {
    return res.status(429).json({
      success: false,
      message: "Document processing limit reached. Try again later.",
    });
  },
});
const deletionLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler(_req, res) {
    return res.status(429).json({
      success: false,
      message: "Document deletion limit reached. Try again later.",
    });
  },
});

const storage = multer.memoryStorage();

export const upload = multer({storage,limits: {fileSize: MAX_PDF_SIZE_BYTES,},
  fileFilter: (req, file, cb) => {
    const metadataError = validatePdfMetadata({
      originalname: file.originalname,
      mimetype: file.mimetype,
    });
    if (!metadataError) {
      return cb(null, true);
    }

    const error = new Error(metadataError.message);
    error.code = "UNSUPPORTED_FILE_TYPE";
    return cb(error);
  },
});

// Upload a PDF
documentRouter.post(
  "/upload",
  authMiddleware,
  upload.single("document"),
  uploadController
);

documentRouter.get(
  "/documents/:documentId/file",
  authMiddleware,
  getDocumentFileAccessController,
);

documentRouter.delete(
  "/documents/:documentId",
  authMiddleware,
  deletionLimiter,
  deleteDocumentController,
);

// Extract PDF text and index it in Pinecone
documentRouter.post(
  "/:documentId/extract",
  authMiddleware,
  processingLimiter,
  extractDocumentText
);

// Ask a question about a research paper
documentRouter.post(
  "/:documentId/ask",
  authMiddleware,
  questionLimiter,
  answerQuestionController
);


documentRouter.get(
  "/documents",
  authMiddleware,
  getUserDocumentsController
);


export default documentRouter;