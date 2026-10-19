import express from "express";

import {
  reviewPaperController,
  getDocumentReviewsController,
} from "../controller/review.controller.js";

import { authMiddleware } from "../middleware/auth.middleware.js";

const reviewRouter = express.Router();

// Generate a review using LangGraph and save it to MongoDB
reviewRouter.post(
  "/:documentId",
  authMiddleware,
  reviewPaperController
);

// Fetch previously saved reviews
reviewRouter.get(
  "/:documentId",
  authMiddleware,
  getDocumentReviewsController
);

export default reviewRouter;