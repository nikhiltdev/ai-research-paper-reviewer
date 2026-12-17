import assert from "node:assert/strict";
import test from "node:test";
import {
  MAX_PDF_SIZE_BYTES,
  validatePdfUpload,
} from "../src/service/pdf-validation.service.js";

function makeFile(overrides = {}) {
  return {
    originalname: "paper.pdf",
    mimetype: "application/pdf",
    buffer: Buffer.from("%PDF-1.7\npaper content"),
    ...overrides,
  };
}

test("accepts a PDF with the expected extension, MIME type, and signature", () => {
  assert.equal(validatePdfUpload(makeFile()), null);
});

test("rejects a spoofed PDF MIME type without a PDF signature", () => {
  const error = validatePdfUpload(
    makeFile({ buffer: Buffer.from("not actually a PDF") }),
  );
  assert.equal(error.status, 400);
});

test("rejects files that do not have a PDF extension or MIME type", () => {
  assert.equal(
    validatePdfUpload(makeFile({ originalname: "paper.txt" })).status,
    415,
  );
  assert.equal(
    validatePdfUpload(makeFile({ mimetype: "text/plain" })).status,
    415,
  );
});

test("enforces the 10 MB upload limit", () => {
  const buffer = Buffer.alloc(MAX_PDF_SIZE_BYTES + 1);
  Buffer.from("%PDF-").copy(buffer);
  assert.equal(validatePdfUpload(makeFile({ buffer })).status, 413);
});
