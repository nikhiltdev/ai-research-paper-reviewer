import mongoose from "mongoose";

const cleanupTaskSchema = new mongoose.Schema(
  {
    dedupeKey: {
      type: String,
      required: true,
      unique: true,
    },
    type: {
      type: String,
      enum: ["orphan-file", "document"],
      required: true,
    },
    documentId: {
      type: String,
      default: null,
    },
    userId: {
      type: String,
      default: null,
    },
    fileId: {
      type: String,
      default: null,
    },
    cleanupFile: {
      type: Boolean,
      default: false,
    },
    cleanupVectors: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: ["pending", "processing", "failed"],
      default: "pending",
      index: true,
    },
    attempts: {
      type: Number,
      default: 0,
    },
    nextAttemptAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    lastErrorCode: {
      type: String,
      maxlength: 100,
      default: null,
    },
  },
  { timestamps: true },
);

cleanupTaskSchema.index({ status: 1, nextAttemptAt: 1 });

const cleanupTaskModel = mongoose.model("CleanupTask", cleanupTaskSchema);

export default cleanupTaskModel;
