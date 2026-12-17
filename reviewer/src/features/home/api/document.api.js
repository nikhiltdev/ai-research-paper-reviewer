import apiClient from "../../../api/apiClient.js";

export async function fetchDocuments() {
  const { data } = await apiClient.get("/documents");
  return data.documents;
}

export async function fetchDocumentFileUrl(documentId) {
  const { data } = await apiClient.get(`/documents/${documentId}/file`);
  return data;
}

export async function removeDocument(documentId) {
  const { data } = await apiClient.delete(`/documents/${documentId}`);
  return data;
}

export async function uploadDocument(file, onUploadProgress) {
  const formData = new FormData();
  const title = file.name.replace(/\.pdf$/i, "").trim();

  formData.append("title", title || file.name);
  formData.append("document", file);

  const { data } = await apiClient.post("/upload", formData, {
    onUploadProgress: (event) => {
      if (event.total) {
        onUploadProgress?.(Math.round((event.loaded * 100) / event.total));
      }
    },
  });

  return data.document;
}

export async function extractDocumentText(documentId) {
  const { data } = await apiClient.post(`/${documentId}/extract`);
  return data;
}

export async function askDocumentQuestion(documentId, question) {
  const { data } = await apiClient.post(`/${documentId}/ask`, { question });
  return data;
}
