import apiClient from "../../../api/apiClient.js";

export async function fetchDocumentReviews(documentId) {
  const { data } = await apiClient.get(`/review/${documentId}`);
  return data.reviews;
}

export async function generateDocumentReview(documentId) {
  const { data } = await apiClient.post(`/review/${documentId}`);
  return data.review;
}
