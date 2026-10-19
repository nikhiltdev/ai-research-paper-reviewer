
import mongoose from "mongoose";
import documentModel from "../model/document.model.js";
import reviewModel from "../model/review.model.js";
import { reviewResearchPaper } from "../service/paper-question.service.js"

// Generate and save a research paper review
export async function reviewPaperController(req, res) {
  try {
    const { documentId } = req.params;
    const userId = req.user.id;

    // 1. Validate document ID
    if (!mongoose.isValidObjectId(documentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID",
      });
    }

    // 2. Check whether the document belongs to the logged-in user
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

    // 3. Generate the review using LangGraph
    const result = await reviewResearchPaper(
      document._id.toString(),
      userId.toString()
    );

    // 4. Ensure the AI generated a final review
    if (
      typeof result?.finalReview !== "string" ||
      !result.finalReview.trim()
    ) {
      return res.status(500).json({
        success: false,
        message: "AI failed to generate the final review",
      });
    }

    // 5. Save the review in MongoDB
    const savedReview = await reviewModel.create({
      document: document._id,
      user: userId,
      objectives: result.objectives ?? "",
      methodology: result.methodology ?? "",
      strengths: result.strengths ?? "",
      limitations: result.limitations ?? "",
      finalReview: result.finalReview,
    });

    return res.status(201).json({
      success: true,
      message: "Research paper reviewed and saved successfully",
      review: savedReview,
    });
  } catch (error) {
    console.error("Paper review error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to review research paper",
    });
  }
}

// Fetch saved reviews for a document
export async function getDocumentReviewsController(req, res) {
  try {
    const { documentId } = req.params;
    const userId = req.user.id;

    // 1. Validate document ID
    if (!mongoose.isValidObjectId(documentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID",
      });
    }

    // 2. Verify document ownership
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

    // 3. Fetch reviews belonging to this user and document
    const reviews = await reviewModel
      .find({
        document: document._id,
        user: userId,
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      message: "Reviews fetched successfully",
      totalReviews: reviews.length,
      reviews,
    });
  } catch (error) {
    console.error("Fetch reviews error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch research paper reviews",
    });
  }
}
