import path from "node:path";

export const MAX_PDF_SIZE_BYTES = 10 * 1024 * 1024;

export function validatePdfMetadata(file) {
  if (
    !file ||
    file.mimetype !== "application/pdf" ||
    path.extname(file.originalname || "").toLowerCase() !== ".pdf"
  ) {
    return {
      status: 415,
      message: "Only PDF files are allowed.",
    };
  }

  return null;
}

export function validatePdfUpload(file) {
  const metadataError = validatePdfMetadata(file);
  if (metadataError) return metadataError;

  if (!Buffer.isBuffer(file.buffer) || file.buffer.length === 0) {
    return {
      status: 400,
      message: "The uploaded file is empty or invalid.",
    };
  }

  if (file.buffer.length > MAX_PDF_SIZE_BYTES) {
    return {
      status: 413,
      message: "PDF must be 10 MB or smaller.",
    };
  }

  const header = file.buffer.subarray(0, Math.min(file.buffer.length, 1024));
  if (!header.includes(Buffer.from("%PDF-"))) {
    return {
      status: 400,
      message: "The uploaded file is not a valid PDF.",
    };
  }

  return null;
}
