import express from "express";
import multer from "multer";

import {uploadController,extractDocumentText,answerQuestionController} from "../controller/document.controller.js";

import { authMiddleware } from "../middleware/auth.middleware.js";

const documentRouter = express.Router();

const storage = multer.memoryStorage();

export const upload = multer({storage,limits: {fileSize: 10 * 1024 * 1024,},
  fileFilter: (req, file, cb) => {
    if (file.mimetype === "application/pdf") {
      return cb(null, true);
    }

    return cb(new Error("Only PDF files are allowed"));
  },
});

// Upload a PDF
documentRouter.post(
  "/upload",
  authMiddleware,
  upload.single("document"),
  uploadController
);

// Extract PDF text and index it in Pinecone
documentRouter.post(
  "/:documentId/extract",
  authMiddleware,
  extractDocumentText
);

// Ask a question about a research paper
documentRouter.post(
  "/:documentId/ask",
  authMiddleware,
  answerQuestionController
);

export default documentRouter;