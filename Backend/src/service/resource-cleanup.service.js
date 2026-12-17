import cleanupTaskModel from "../model/cleanup-task.model.js";
import documentModel from "../model/document.model.js";
import reviewModel from "../model/review.model.js";
import { deleteFile } from "./storage.service.js";
import { deleteDocumentVectors } from "./rag.service.js";

let workerTimer;
let workerRunning = false;

export async function queueCleanupTask(task) {
  return cleanupTaskModel.findOneAndUpdate(
    { dedupeKey: task.dedupeKey },
    { $setOnInsert: task },
    { upsert: true, new: true },
  );
}

export async function processCleanupTask(taskId) {
  const task = await cleanupTaskModel.findOneAndUpdate(
    {
      _id: taskId,
      status: { $in: ["pending", "failed"] },
      nextAttemptAt: { $lte: new Date() },
    },
    {
      $set: { status: "processing" },
      $inc: { attempts: 1 },
    },
    { new: true },
  );

  if (!task) return false;

  try {
    if (task.type === "document") {
      await reviewModel.deleteMany({
        document: task.documentId,
        user: task.userId,
      });
      await documentModel.deleteOne({
        _id: task.documentId,
        user: task.userId,
      });
    }

    if (task.cleanupFile && !task.fileId) {
      throw new Error("Missing ImageKit file ID for cleanup");
    }

    if (task.cleanupFile) {
      await deleteFile(task.fileId);
    }

    if (task.cleanupVectors && task.documentId && task.userId) {
      await deleteDocumentVectors(task.documentId, task.userId);
    }

    await cleanupTaskModel.deleteOne({ _id: task._id });
    return true;
  } catch (error) {
    const retryDelay = Math.min(
      24 * 60 * 60 * 1000,
      30 * 1000 * 2 ** Math.min(task.attempts, 10),
    );
    await cleanupTaskModel.updateOne(
      { _id: task._id },
      {
        $set: {
          status: "failed",
          nextAttemptAt: new Date(Date.now() + retryDelay),
          lastErrorCode: String(error.code || error.name || "cleanup-error")
            .slice(0, 100),
        },
      },
    );
    console.error("Resource cleanup attempt failed:", error.name || "Error", error.code);
    return false;
  }
}

export async function processPendingCleanupTasks() {
  if (workerRunning) return;
  workerRunning = true;

  try {
    await cleanupTaskModel.updateMany(
      {
        status: "processing",
        updatedAt: { $lt: new Date(Date.now() - 5 * 60 * 1000) },
      },
      {
        $set: {
          status: "failed",
          nextAttemptAt: new Date(),
          lastErrorCode: "worker-timeout",
        },
      },
    );

    const pendingDocuments = await documentModel
      .find({ deletionStatus: "pending" })
      .select("_id user fileId");

    for (const document of pendingDocuments) {
      await cleanupTaskModel.updateOne(
        { dedupeKey: `document:${document._id}:${document.user}` },
        {
          $setOnInsert: {
            dedupeKey: `document:${document._id}:${document.user}`,
            type: "document",
            documentId: document._id.toString(),
            userId: document.user.toString(),
            fileId: document.fileId,
            cleanupFile: true,
            cleanupVectors: true,
          },
        },
        { upsert: true },
      );
    }

    const dueTasks = await cleanupTaskModel
      .find({
        status: { $in: ["pending", "failed"] },
        nextAttemptAt: { $lte: new Date() },
      })
      .select("_id")
      .sort({ nextAttemptAt: 1 })
      .limit(20);

    for (const task of dueTasks) {
      await processCleanupTask(task._id);
    }
  } catch (error) {
    console.error("Cleanup worker failed:", error.name || "Error", error.code);
  } finally {
    workerRunning = false;
  }
}

export function startCleanupWorker() {
  if (workerTimer) return;

  void processPendingCleanupTasks();
  workerTimer = setInterval(() => {
    void processPendingCleanupTasks();
  }, 30 * 1000);
  workerTimer.unref();
}

export function stopCleanupWorker() {
  if (workerTimer) {
    clearInterval(workerTimer);
    workerTimer = undefined;
  }
}
