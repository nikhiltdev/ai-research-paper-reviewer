import mongoose from "mongoose";
import multer from "multer";

export function notFoundHandler(req, res) {
  return res.status(404).json({
    success: false,
    message: "Route not found",
  });
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof multer.MulterError) {
    const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    return res.status(status).json({
      success: false,
      message:
        error.code === "LIMIT_FILE_SIZE"
          ? "PDF must be 10 MB or smaller."
          : "The uploaded file could not be accepted.",
    });
  }

  if (error.code === "UNSUPPORTED_FILE_TYPE") {
    return res.status(415).json({
      success: false,
      message: "Only PDF files are allowed.",
    });
  }

  if (error instanceof mongoose.Error.ValidationError) {
    return res.status(400).json({
      success: false,
      message: "Request data is invalid.",
    });
  }

  if (error instanceof mongoose.Error.CastError) {
    return res.status(400).json({
      success: false,
      message: "A request identifier is invalid.",
    });
  }

  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "A record with the supplied unique value already exists.",
    });
  }

  if (error.message === "CORS origin is not allowed") {
    return res.status(403).json({
      success: false,
      message: "Origin is not allowed.",
    });
  }

  if (Number.isInteger(error.status) && error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({
      success: false,
      message: "Request could not be processed.",
    });
  }

  console.error("Unhandled request error:", error.name || "Error", error.code);
  return res.status(500).json({
    success: false,
    message: "An unexpected server error occurred.",
  });
}
