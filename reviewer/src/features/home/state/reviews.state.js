import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  fetchDocumentReviews,
  generateDocumentReview,
} from "../api/review.api.js";
import { deleteDocument } from "./document.state.js";

function getErrorMessage(error, fallback) {
  return error.response?.data?.message || error.message || fallback;
}

function getReviewEntry(state, documentId) {
  if (!state.reviewsByDocument[documentId]) {
    state.reviewsByDocument[documentId] = {
      reviews: [],
      status: "idle",
      error: null,
      generateStatus: "idle",
      generateError: null,
    };
  }

  return state.reviewsByDocument[documentId];
}

export const generateReview = createAsyncThunk(
  "reviews/generate",
  async (documentId, { rejectWithValue }) => {
    try {
      const review = await generateDocumentReview(documentId);
      if (!review || typeof review.finalReview !== "string") {
        return rejectWithValue("The review response did not include a final review.");
      }

      return { documentId, review };
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Could not generate the review."),
      );
    }
  },
);

export const getDocumentReview = createAsyncThunk(
  "reviews/getDocumentReview",
  async (documentId, { rejectWithValue }) => {
    try {
      const reviews = await fetchDocumentReviews(documentId);
      if (!Array.isArray(reviews)) {
        return rejectWithValue(
          "The review list response was not in the expected format.",
        );
      }

      return { documentId, reviews };
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Could not load saved reviews."),
      );
    }
  },
  {
    condition: (documentId, { getState }) => {
      const status =
        getState().reviewer.reviewsByDocument[documentId]?.status;
      return status !== "pending" && status !== "fulfilled";
    },
  },
);

const initialState = {
  reviewsByDocument: {},
};

const reviewsSlice = createSlice({
  name: "reviews",
  initialState,
  reducers: {
    resetReviewsState() {
      return initialState;
    },
    clearReviewError(state, action) {
      const entry = state.reviewsByDocument[action.payload];
      if (entry) {
        entry.error = null;
        entry.generateError = null;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(deleteDocument.fulfilled, (state, action) => {
        delete state.reviewsByDocument[action.payload.documentId];
      })
      .addCase(getDocumentReview.pending, (state, action) => {
        const entry = getReviewEntry(state, action.meta.arg);
        entry.status = "pending";
        entry.error = null;
        entry.generateError = null;
      })
      .addCase(getDocumentReview.fulfilled, (state, action) => {
        const entry = getReviewEntry(state, action.payload.documentId);
        entry.reviews = action.payload.reviews;
        entry.status = "fulfilled";
        entry.error = null;
        entry.generateError = null;
      })
      .addCase(getDocumentReview.rejected, (state, action) => {
        const entry = getReviewEntry(state, action.meta.arg);
        entry.status = "rejected";
        entry.error = action.payload || action.error.message;
      })
      .addCase(generateReview.pending, (state, action) => {
        const entry = getReviewEntry(state, action.meta.arg);
        entry.generateStatus = "pending";
        entry.generateError = null;
        entry.error = null;
      })
      .addCase(generateReview.fulfilled, (state, action) => {
        const entry = getReviewEntry(state, action.payload.documentId);
        entry.reviews = [action.payload.review, ...entry.reviews];
        entry.generateStatus = "fulfilled";
        entry.generateError = null;
        entry.status = "fulfilled";
        entry.error = null;
      })
      .addCase(generateReview.rejected, (state, action) => {
        const entry = getReviewEntry(state, action.meta.arg);
        entry.generateStatus = "rejected";
        entry.generateError = action.payload || action.error.message;
      });
  },
});

export const { clearReviewError, resetReviewsState } = reviewsSlice.actions;
export default reviewsSlice.reducer;