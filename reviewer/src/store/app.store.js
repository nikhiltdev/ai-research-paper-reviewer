import { configureStore } from "@reduxjs/toolkit";
import authReducer from "../features/auth/state/auth.state.js";
import documentReducer from "../features/home/state/document.state.js";
import reviewerReducer from "../features/home/state/reviews.state.js";

const appStore = configureStore({
  reducer: {
    auth: authReducer,
    documents: documentReducer,
    reviewer: reviewerReducer,
  },
});

export default appStore;