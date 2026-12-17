
import { isValidObjectId } from "../utils/validation.js";
import documentModel from "../model/document.model.js";
import reviewModel from "../model/review.model.js";
import { reviewResearchPaper } from "../langraph/ai-serach-flow.js"

// Generate and save a research paper review
export async function reviewPaperController(req, res) {
  try {
    const { documentId } = req.params;
    const userId = req.user.id;

    // 1. Validate document ID
    if (!isValidObjectId(documentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID",
      });
    }

    // 2. Check whether the document belongs to the logged-in user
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
        message: "Document processing must finish before generating a review.",
      });
    }

    const lockStartedAt = new Date();
    const staleLockBefore = new Date(Date.now() - 30 * 60 * 1000);
    const lockedDocument = await documentModel.findOneAndUpdate(
      {
        _id: document._id,
        user: userId,
        ingestionStatus: "completed",
        deletionStatus: { $ne: "pending" },
        $or: [
          { reviewGenerationStatus: { $ne: "pending" } },
          { reviewGenerationStartedAt: { $lte: staleLockBefore } },
          { reviewGenerationStartedAt: null },
        ],
      },
      {
        $set: {
          reviewGenerationStatus: "pending",
          reviewGenerationStartedAt: lockStartedAt,
        },
      },
      { new: true },
    );

    if (!lockedDocument) {
      return res.status(409).json({
        success: false,
        message: "A review is already being generated for this document.",
      });
    }

    try {
      const result = await reviewResearchPaper(
        lockedDocument._id.toString(),
        userId.toString()
      );

      if (
        typeof result?.finalReview !== "string" ||
        !result.finalReview.trim()
      ) {
        return res.status(502).json({
          success: false,
          message: "AI could not generate a complete review.",
        });
      }

      const stillOwnsLock = await documentModel.exists({
        _id: lockedDocument._id,
        user: userId,
        deletionStatus: { $ne: "pending" },
        reviewGenerationStatus: "pending",
        reviewGenerationStartedAt: lockStartedAt,
      });

      if (!stillOwnsLock) {
        return res.status(409).json({
          success: false,
          message: "Review generation lock expired; retry the request.",
        });
      }

      const savedReview = await reviewModel.create({
        document: lockedDocument._id,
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
      console.error("Paper review error:", error.name || "Error", error.code);
      const noContext = error.code === "NO_RELEVANT_CONTENT";
      return res.status(noContext ? 422 : 502).json({
        success: false,
        message: noContext
          ? "No indexed content was found for this document."
          : "Unable to generate a review right now.",
      });
    } finally {
      await documentModel.updateOne(
        {
          _id: lockedDocument._id,
          user: userId,
          reviewGenerationStatus: "pending",
          reviewGenerationStartedAt: lockStartedAt,
        },
        {
          $set: {
            reviewGenerationStatus: "idle",
            reviewGenerationStartedAt: null,
          },
        },
      );
    }
  } catch (error) {
    console.error("Paper review request error:", error.name || "Error", error.code);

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
    if (!isValidObjectId(documentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID",
      });
    }

    // 2. Verify document ownership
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
    console.error("Fetch reviews error:", error.name || "Error", error.code);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch research paper reviews",
    });
  }
}
