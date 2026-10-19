
import { PDFParse } from "pdf-parse";

export async function extractPdfText(pdfBuffer) {
  if (!Buffer.isBuffer(pdfBuffer) || pdfBuffer.length === 0) {
    throw new Error("A valid PDF buffer is required");
  }

  const parser = new PDFParse({
    data: pdfBuffer,
  });

  try {
    const result = await parser.getText();
    const extractedText = result.text?.trim();

    if (!extractedText) {
      throw new Error(
        "No readable text found. The PDF may be scanned."
      );
    }

    return extractedText;
  } finally {
    await parser.destroy();
  }
}
