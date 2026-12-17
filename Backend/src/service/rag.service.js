
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import { Pinecone } from "@pinecone-database/pinecone";

const textSplitter = new RecursiveCharacterTextSplitter({
  chunkSize: 1000,
  chunkOverlap: 150,
});

const embeddings = new GoogleGenerativeAIEmbeddings({
  model: "gemini-embedding-001",
  apiKey: process.env.GEMINI_API_KEY,
});

const pinecone = new Pinecone({
  apiKey: process.env.PINECONE_API_KEY,
});

const index = pinecone.Index(process.env.PINECONE_INDEX_NAME);

// Store the document's text chunks in Pinecone
export async function indexDocumentText(
  extractedText,
  documentId,
  userId
) {
  if (
    typeof extractedText !== "string" ||
    !extractedText.trim()
  ) {
    throw new Error("Extracted PDF text is empty");
  }

  if (!documentId || !userId) {
    throw new Error("Document ID and user ID are required");
  }

  const chunks = await textSplitter.splitText(extractedText);

  if (chunks.length === 0) {
    throw new Error("No text chunks were created");
  }

  // Generate an embedding for each chunk
  const vectors = await embeddings.embedDocuments(chunks);

  // Remove old vectors belonging to this document and user
  await index.deleteMany({
    filter: {
      documentId: { $eq: String(documentId) },
      userId: { $eq: String(userId) },
    },
  });

  // Prepare records with predictable IDs
  const records = chunks.map((chunk, i) => ({
    id: `${documentId}-${i}`,
    values: vectors[i],
    metadata: {
      documentId: String(documentId),
      userId: String(userId),
      chunkIndex: i,
      text: chunk,
    },
  }));

  // Upload records in batches of 100
  for (let i = 0; i < records.length; i += 100) {
    await index.upsert({
      records: records.slice(i, i + 100),
    });
  }

  return {
    documentId: String(documentId),
    totalChunks: chunks.length,
  };
}

// Retrieve relevant chunks for a question or review
export async function retrieveRelevantChunks(
  question,
  documentId,
  userId,
  topK = 5
) {
  if (typeof question !== "string" || !question.trim()) {
    throw new Error("Question is required");
  }

  if (!documentId || !userId) {
    throw new Error("Document ID and user ID are required");
  }

  if (!Number.isInteger(topK) || topK < 1) {
    throw new Error("topK must be a positive integer");
  }

  // Convert the question into an embedding
  const questionVector = await embeddings.embedQuery(
    question.trim()
  );

  // Search only within this user's document
  const results = await index.query({
    vector: questionVector,
    topK,
    includeMetadata: true,
    filter: {
      documentId: { $eq: String(documentId) },
      userId: { $eq: String(userId) },
    },
  });

  return (results.matches ?? []).map((match) => ({
    text: match.metadata?.text ?? "",
    score: match.score,
    chunkIndex: match.metadata?.chunkIndex,
  }));
}

export async function deleteDocumentVectors(documentId, userId) {
  if (!documentId || !userId) {
    throw new Error("Document ID and user ID are required");
  }

  await index.deleteMany({
    filter: {
      documentId: { $eq: String(documentId) },
      userId: { $eq: String(userId) },
    },
  });
}
