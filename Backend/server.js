import dotenv from "dotenv";
import mongoose from "mongoose";
import { connectionDB } from "./src/config/db.js";
import { validateEnvironment } from "./src/config/env.js";

dotenv.config();

const config = validateEnvironment();
await connectionDB();

const { default: app } = await import("./src/app.js");
const cleanupService = await import("./src/service/resource-cleanup.service.js");
const server = app.listen(config.port, () => {
  console.log(`Server listening on port ${config.port}.`);
});

server.on("listening", cleanupService.startCleanupWorker);
server.on("error", (error) => {
  console.error("HTTP server failed:", error.name || "Error", error.code);
  process.exitCode = 1;
});

let shuttingDown = false;
async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`Received ${signal}; shutting down.`);
  cleanupService.stopCleanupWorker();

  server.close(async (error) => {
    if (error) {
      console.error("HTTP server shutdown failed:", error.name || "Error", error.code);
      process.exitCode = 1;
    }

    await mongoose.disconnect();
  });
}

process.once("SIGINT", () => void shutdown("SIGINT"));
process.once("SIGTERM", () => void shutdown("SIGTERM"));