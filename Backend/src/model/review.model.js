import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
  {
    document: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Document",
      required: true,
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    objectives: {
      type: String,
      default: "",
    },

    methodology: {
      type: String,
      default: "",
    },

    strengths: {
      type: String,
      default: "",
    },

    limitations: {
      type: String,
      default: "",
    },

    finalReview: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

const reviewModel = mongoose.model("Review", reviewSchema);

export default reviewModel;