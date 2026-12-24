import {
  createAsyncThunk,
  createSlice,
  type PayloadAction,
} from "@reduxjs/toolkit";

import {
  api,
  ApiRequestError,
  setAccessToken,
  clearAccessToken,
} from "../../services/api";

export interface User {
  id: string;
  name: string;
  email: string;
  gender: "male" | "female" | null;
  weight: number | null;
  activity: string | null;
  avatarUrl: string | null;
  dailyNorm: number;
  createdAt?: string;
  updatedAt?: string;
}

interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

interface LoginInput {
  email: string;
  password: string;
}

interface AuthResponse {
  message: string;
  user: User;
}
interface LoginResponse extends AuthResponse {
  accessToken: string;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isInitialized: boolean;
  error: string | null;
}

const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  isLoading: false,
  isInitialized: false,
  error: null,
};

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "An unexpected error occurred";
}

export const registerUser = createAsyncThunk<
  AuthResponse,
  RegisterInput,
  { rejectValue: string }
>(
  "auth/register",
  async (credentials, { rejectWithValue }) => {
    try {
      return await api.post<AuthResponse>(
        "/api/auth/register",
        credentials
      );
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  }
);

export const loginUser = createAsyncThunk<
  User,
  LoginInput,
  { rejectValue: string }
>(
  "auth/login",
  async (credentials, { rejectWithValue }) => {
    try {
      const response = await api.post<LoginResponse>(
        "/api/auth/login",
        credentials
      );

      if (
        typeof response.accessToken !== "string" ||
        !response.accessToken
      ) {
        throw new ApiRequestError("Access token is missing");
      }

      setAccessToken(response.accessToken);

      return response.user;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  }
);

export const fetchCurrentUser = createAsyncThunk<
  User | null,
  void,
  { rejectValue: string }
>(
  "auth/me",
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get<{ user: User }>(
        "/api/auth/me"
      );

      return response.user;
    } catch (error) {
      if (
        error instanceof ApiRequestError &&
        error.status === 401
      ) {
        return null;
      }

      return rejectWithValue(getErrorMessage(error));
    }
  }
);

export const logoutUser = createAsyncThunk<
  void,
  void,
  { rejectValue: string }
>(
  "auth/logout",
  async (_, { rejectWithValue }) => {
    try {
      await api.post("/api/auth/logout");

      clearAccessToken();
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  }
);

const authSlice = createSlice({
  name: "auth",
  initialState,

  reducers: {
    setUser(state, action: PayloadAction<User>) {
      state.user = action.payload;
      state.isAuthenticated = true;
      state.isLoading = false;
      state.error = null;
    },

    clearAuth(state) {
      state.user = null;
      state.isAuthenticated = false;
      state.isLoading = false;
      state.error = null;
    },

    setAuthLoading(state, action: PayloadAction<boolean>) {
      state.isLoading = action.payload;
    },

    setAuthError(state, action: PayloadAction<string | null>) {
      state.error = action.payload;
      state.isLoading = false;
    },
  },

  extraReducers: (builder) => {
    builder

      // Registration
      .addCase(registerUser.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state) => {
        state.isLoading = false;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload ?? "Registration failed";
      })

      // Login
      .addCase(loginUser.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.user = action.payload;
        state.isAuthenticated = true;
        state.isLoading = false;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload ?? "Login failed";
      })

      // Restore session
      .addCase(fetchCurrentUser.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        state.user = action.payload;
        state.isAuthenticated = Boolean(action.payload);
        state.isLoading = false;
        state.isInitialized = true;
      })
      .addCase(fetchCurrentUser.rejected, (state, action) => {
        state.user = null;
        state.isAuthenticated = false;
        state.isLoading = false;
        state.isInitialized = true;
        state.error = action.payload ?? "Session check failed";
      })

      // Logout
      .addCase(logoutUser.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.user = null;
        state.isAuthenticated = false;
        state.isLoading = false;
      })
      .addCase(logoutUser.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload ?? "Logout failed";
      });
  },
});

export const {
  setUser,
  clearAuth,
  setAuthLoading,
  setAuthError,
} = authSlice.actions;

export default authSlice.reducer;