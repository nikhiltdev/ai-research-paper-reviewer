import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  getCurrentUser as fetchCurrentUser,
  login,
  logoutRequest,
  register,
  updateProfile as updateProfileApi,
} from "../api/auth.api.js";

export const registerUser = createAsyncThunk(
  "auth/register",
  async (userData, { rejectWithValue }) => {
    try {
      return await register(userData);
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message || "Registration failed",
      );
    }
  },
);

export const loginUser = createAsyncThunk(
  "auth/login",
  async (credentials, { rejectWithValue }) => {
    try {
      return await login(credentials);
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message || "Login failed",
      );
    }
  },
);

export const getCurrentUser = createAsyncThunk(
  "auth/getCurrentUser",
  async (_, { rejectWithValue }) => {
    try {
      return await fetchCurrentUser();
    } catch (error) {
      return rejectWithValue(
        {
          message:
            error.response?.data?.message ||
            error.message ||
            "Unable to fetch user",
          status: error.response?.status ?? null,
        },
      );
    }
  },
  {
    condition: (_, { getState }) =>
      getState().auth.hydrationStatus !== "loading" &&
      getState().auth.hydrationStatus !== "authenticated" &&
      getState().auth.hydrationStatus !== "unauthenticated",
  },
);

export const logoutUser = createAsyncThunk(
  "auth/logout",
  async (_, { rejectWithValue }) => {
    try {
      return await logoutRequest();
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message || "Logout failed",
      );
    }
  },
);

export const updateUserProfile = createAsyncThunk(
  "auth/updateProfile",
  async (profile, { rejectWithValue }) => {
    try {
      return await updateProfileApi(profile);
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message || "Profile update failed",
      );
    }
  },
);

const initialState = {
  user: null,
  status: "idle",
  error: null,
  hydrationStatus: "idle",
  hydrationError: null,
  logoutStatus: "idle",
  logoutError: null,
  profileStatus: "idle",
  profileError: null,
  profileSuccess: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    clearAuthError(state) {
      state.error = null;
      state.logoutError = null;
      state.profileError = null;
      state.profileSuccess = null;
    },
    logout(state) {
      state.user = null;
      state.status = "idle";
      state.error = null;
      state.hydrationStatus = "unauthenticated";
      state.hydrationError = null;
      state.logoutStatus = "idle";
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(registerUser.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        const user = action.payload?.user ?? action.payload?.newUser;
        state.user = user
          ? {
              _id: user._id,
              fullname: user.fullname,
              email: user.email,
            }
          : null;
        state.status = "succeeded";
        state.hydrationStatus = "authenticated";
        state.hydrationError = null;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload || action.error.message;
      })
      .addCase(loginUser.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        const user = action.payload?.user ?? action.payload?.newUser;
        state.user = user
          ? {
              _id: user._id,
              fullname: user.fullname,
              email: user.email,
            }
          : null;
        state.status = "succeeded";
        state.hydrationStatus = "authenticated";
        state.hydrationError = null;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload || action.error.message;
      })
      .addCase(getCurrentUser.pending, (state) => {
        state.hydrationStatus = "loading";
        state.hydrationError = null;
      })
      .addCase(getCurrentUser.fulfilled, (state, action) => {
        const user = action.payload;
        state.user = user
          ? {
              _id: user._id,
              fullname: user.fullname,
              email: user.email,
            }
          : null;
        state.hydrationStatus = user ? "authenticated" : "unauthenticated";
        state.hydrationError = null;
      })
      .addCase(getCurrentUser.rejected, (state, action) => {
        if (action.payload?.status === 401 || action.payload?.status === 404) {
          state.user = null;
          state.hydrationStatus = "unauthenticated";
          state.hydrationError = null;
        } else {
          state.hydrationStatus = "failed";
          state.hydrationError =
            action.payload?.message ||
            action.error.message ||
            "Unable to verify your session.";
        }
      })
      .addCase(logoutUser.pending, (state) => {
        state.logoutStatus = "loading";
        state.logoutError = null;
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.logoutStatus = "succeeded";
        state.logoutError = null;
      })
      .addCase(logoutUser.rejected, (state, action) => {
        state.logoutStatus = "failed";
        state.logoutError = action.payload || action.error.message;
      })
      .addCase(updateUserProfile.pending, (state) => {
        state.profileStatus = "loading";
        state.profileError = null;
        state.profileSuccess = null;
      })
      .addCase(updateUserProfile.fulfilled, (state, action) => {
        const user = action.payload.user;
        state.user = user
          ? {
              _id: user._id,
              fullname: user.fullname,
              email: user.email,
            }
          : state.user;
        state.profileStatus = "succeeded";
        state.profileError = null;
        state.profileSuccess = action.payload.message;
      })
      .addCase(updateUserProfile.rejected, (state, action) => {
        state.profileStatus = "failed";
        state.profileError = action.payload || action.error.message;
      });
  },
});

export const { clearAuthError, logout } = authSlice.actions;
export default authSlice.reducer;