import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  askDocumentQuestion as askDocumentQuestionApi,
  extractDocumentText,
  fetchDocumentFileUrl,
  fetchDocuments,
  removeDocument as removeDocumentApi,
  uploadDocument as uploadDocumentApi,
} from "../api/document.api.js";

function getErrorDetails(error, fallback) {
  return {
    message:
      error.response?.data?.message || error.message || fallback,
    status: error.response?.status ?? null,
  };
}

export const uploadDocument = createAsyncThunk(
  "documents/upload",
  async (file, { dispatch, rejectWithValue }) => {
    try {
      const document = await uploadDocumentApi(file, (progress) => {
        dispatch(updateUploadProgress(progress));
      });
      if (!document?._id) {
        return rejectWithValue({
          message: "The upload response did not include a document ID.",
          status: null,
        });
      }
      return document;
    } catch (error) {
      return rejectWithValue(
        getErrorDetails(error, "The PDF could not be uploaded."),
      );
    }
  },
);

export const extractDocument = createAsyncThunk(
  "documents/extract",
  async (documentId, { rejectWithValue }) => {
    try {
      const result = await extractDocumentText(documentId);
      if (result.success !== true) {
        return rejectWithValue({
          message: result.message || "PDF extraction or indexing failed.",
          status: null,
        });
      }
      return { documentId, result };
    } catch (error) {
      return rejectWithValue(
        getErrorDetails(error, "PDF extraction or indexing failed."),
      );
    }
  },
);

export const getUserDocuments = createAsyncThunk(
  "documents/getUserDocuments",
  async (_, { rejectWithValue }) => {
    try {
      const documents = await fetchDocuments();
      if (!Array.isArray(documents)) {
        return rejectWithValue({
          message: "The document list response was not in the expected format.",
          status: null,
        });
      }
      return documents;
    } catch (error) {
      return rejectWithValue(
        getErrorDetails(error, "Could not load your documents."),
      );
    }
  },
);

export const getDocumentFileUrl = createAsyncThunk(
  "documents/getFileUrl",
  async (documentId, { rejectWithValue }) => {
    try {
      const result = await fetchDocumentFileUrl(documentId);
      if (typeof result.url !== "string" || !result.url) {
        return rejectWithValue({
          message: "Secure PDF access was not provided.",
          status: null,
        });
      }
      return { documentId, url: result.url };
    } catch (error) {
      return rejectWithValue(
        getErrorDetails(error, "Could not open this PDF."),
      );
    }
  },
  {
    condition: (documentId, { getState }) =>
      getState().documents.fileAccessByDocument[documentId]?.status !==
      "pending",
  },
);

export const deleteDocument = createAsyncThunk(
  "documents/delete",
  async (documentId, { rejectWithValue }) => {
    try {
      const result = await removeDocumentApi(documentId);
      return {
        documentId,
        cleanupPending: result.cleanupPending === true,
        message: result.message,
      };
    } catch (error) {
      return rejectWithValue(
        getErrorDetails(error, "Could not delete this document."),
      );
    }
  },
  {
    condition: (documentId, { getState }) =>
      getState().documents.deletionByDocument[documentId]?.status !==
      "pending",
  },
);

export const askDocumentQuestion = createAsyncThunk(
  "documents/askQuestion",
  async ({ documentId, question }, { rejectWithValue }) => {
    try {
      const result = await askDocumentQuestionApi(documentId, question);
      if (typeof result.answer !== "string" || !result.answer.trim()) {
        return rejectWithValue({
          message: "The answer response did not include an answer.",
          status: null,
        });
      }
      return { documentId, result };
    } catch (error) {
      return rejectWithValue(
        getErrorDetails(error, "Could not answer this question."),
      );
    }
  },
);

const initialState = {
  documents: [],
  selectedDocument: null,
  listStatus: "idle",
  listError: null,
  listErrorStatus: null,
  uploadStatus: "idle",
  uploadError: null,
  uploadProgress: 0,
  uploadedDocument: null,
  extractionStatus: "idle",
  extractionError: null,
  extractionResult: null,
  questionStatus: "idle",
  questionError: null,
  questionResult: null,
  fileAccessByDocument: {},
  processingByDocument: {},
  deletionByDocument: {},
};

const documentSlice = createSlice({
  name: "documents",
  initialState,
  reducers: {
    resetDocumentState() {
      return initialState;
    },
    setSelectedDocument(state, action) {
      state.selectedDocument = action.payload;
    },
    updateUploadProgress(state, action) {
      state.uploadProgress = action.payload;
    },
    resetUploadState(state) {
      state.uploadStatus = "idle";
      state.uploadError = null;
      state.uploadProgress = 0;
      state.uploadedDocument = null;
      state.extractionStatus = "idle";
      state.extractionError = null;
      state.extractionResult = null;
    },
    clearQuestionResult(state) {
      state.questionStatus = "idle";
      state.questionError = null;
      state.questionResult = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(getUserDocuments.pending, (state) => {
        state.listStatus = "pending";
        state.listError = null;
        state.listErrorStatus = null;
      })
      .addCase(getUserDocuments.fulfilled, (state, action) => {
        state.documents = action.payload;
        state.processingByDocument = {};
        state.listStatus = "fulfilled";
        state.listError = null;
        state.listErrorStatus = null;
        if (state.selectedDocument) {
          state.selectedDocument =
            action.payload.find(
              (document) => document._id === state.selectedDocument._id,
            ) || null;
        }
      })
      .addCase(getUserDocuments.rejected, (state, action) => {
        state.listStatus = "rejected";
        state.listError = action.payload?.message || action.error.message;
        state.listErrorStatus = action.payload?.status ?? null;
      })
      .addCase(getDocumentFileUrl.pending, (state, action) => {
        state.fileAccessByDocument[action.meta.arg] = {
          status: "pending",
          url: null,
          error: null,
        };
      })
      .addCase(getDocumentFileUrl.fulfilled, (state, action) => {
        state.fileAccessByDocument[action.payload.documentId] = {
          status: "fulfilled",
          url: action.payload.url,
          error: null,
        };
      })
      .addCase(getDocumentFileUrl.rejected, (state, action) => {
        if (action.meta.condition) return;
        state.fileAccessByDocument[action.meta.arg] = {
          status: "rejected",
          url: null,
          error: action.payload?.message || action.error.message,
        };
      })
      .addCase(deleteDocument.pending, (state, action) => {
        state.deletionByDocument[action.meta.arg] = {
          status: "pending",
          cleanupPending: false,
          error: null,
        };
      })
      .addCase(deleteDocument.fulfilled, (state, action) => {
        const { documentId, cleanupPending } = action.payload;
        state.documents = state.documents.filter(
          (document) => document._id !== documentId,
        );
        if (state.selectedDocument?._id === documentId) {
          state.selectedDocument = null;
        }
        state.deletionByDocument[documentId] = {
          status: "fulfilled",
          cleanupPending,
          error: null,
        };
      })
      .addCase(deleteDocument.rejected, (state, action) => {
        if (action.meta.condition) return;
        state.deletionByDocument[action.meta.arg] = {
          status: "rejected",
          cleanupPending: false,
          error: action.payload?.message || action.error.message,
        };
      })
      .addCase(uploadDocument.pending, (state) => {
        state.uploadStatus = "pending";
        state.uploadError = null;
        state.uploadProgress = 0;
        state.uploadedDocument = null;
        state.extractionStatus = "idle";
        state.extractionError = null;
        state.extractionResult = null;
      })
      .addCase(uploadDocument.fulfilled, (state, action) => {
        state.uploadStatus = "fulfilled";
        state.uploadError = null;
        state.uploadProgress = 100;
        state.uploadedDocument = action.payload;
      })
      .addCase(uploadDocument.rejected, (state, action) => {
        state.uploadStatus = "rejected";
        state.uploadError =
          action.payload?.message || action.error.message || "Upload failed.";
      })
      .addCase(extractDocument.pending, (state, action) => {
        state.extractionStatus = "pending";
        state.extractionError = null;
        state.extractionResult = null;
        state.processingByDocument[action.meta.arg] = {
          status: "pending",
          error: null,
        };
      })
      .addCase(extractDocument.fulfilled, (state, action) => {
        state.extractionStatus = "fulfilled";
        state.extractionError = null;
        state.extractionResult = action.payload.result;
        state.processingByDocument[action.payload.documentId] = {
          status: action.payload.result.ingestionStatus || "completed",
          error: null,
        };
      })
      .addCase(extractDocument.rejected, (state, action) => {
        state.extractionStatus = "rejected";
        state.extractionError =
          action.payload?.message ||
          action.error.message ||
          "PDF extraction or indexing failed.";
        state.processingByDocument[action.meta.arg] = {
          status: "failed",
          error: state.extractionError,
        };
      })
      .addCase(askDocumentQuestion.pending, (state) => {
        state.questionStatus = "pending";
        state.questionError = null;
        state.questionResult = null;
      })
      .addCase(askDocumentQuestion.fulfilled, (state, action) => {
        state.questionStatus = "fulfilled";
        state.questionError = null;
        state.questionResult = action.payload.result;
      })
      .addCase(askDocumentQuestion.rejected, (state, action) => {
        state.questionStatus = "rejected";
        state.questionError =
          action.payload?.message ||
          action.error.message ||
          "Could not answer this question.";
      });
  },
});

export const {
  clearQuestionResult,
  resetDocumentState,
  resetUploadState,
  setSelectedDocument,
  updateUploadProgress,
} = documentSlice.actions;

export default documentSlice.reducer;