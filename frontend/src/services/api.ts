export interface ApiError {
  status: number | null;
  message: string;
}

export class ApiRequestError extends Error implements ApiError {
  status: number | null;

  constructor(message: string, status: number | null = null) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
  }
}

const BASE_URL = import.meta.env.VITE_API_URL;
const ACCESS_TOKEN_KEY = "watertracker_access_token";

let refreshPromise: Promise<string | null> | null = null;
let authGeneration = 0;

export function getAccessToken(): string | null {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function setAccessToken(token: string): void {
  authGeneration += 1;
  localStorage.setItem(ACCESS_TOKEN_KEY, token);
}

export function clearAccessToken(): void {
  authGeneration += 1;
  localStorage.removeItem(ACCESS_TOKEN_KEY);
}

const AUTH_ENDPOINTS = new Set([
  "/api/auth/register",
  "/api/auth/login",
  "/api/auth/refresh",
  "/api/auth/logout",
]);

type HttpMethod = "GET" | "POST" | "PATCH" | "DELETE";

interface RequestOptions {
  method?: HttpMethod;
  body?: unknown;
  headers?: HeadersInit;
}

async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) {
    return refreshPromise;
  }

  const generation = authGeneration;

  refreshPromise = (async () => {
    try {
      const response = await request<{ accessToken: string }>(
        "/api/auth/refresh",
        { method: "POST" }
      );

      if (generation !== authGeneration) {
        return null;
      }

      if (
        typeof response.accessToken !== "string" ||
        !response.accessToken
      ) {
        throw new ApiRequestError(
          "Invalid refresh response"
        );
      }

      localStorage.setItem(
        ACCESS_TOKEN_KEY,
        response.accessToken
      );

      return response.accessToken;
    } catch (error) {
      if (generation !== authGeneration) {
        return null;
      }

      if (
        error instanceof ApiRequestError &&
        error.status === 401
      ) {
        clearAccessToken();

        window.dispatchEvent(
          new Event("watertracker:session-expired")
        );

        return null;
      }

      throw error;
    }
  })();

  try {
    return await refreshPromise;
  } finally {
    refreshPromise = null;
  }
}

async function request<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  const { method = "GET", body, headers } = options;

  if (!BASE_URL) {
    throw new ApiRequestError(
      "VITE_API_URL is not configured"
    );
  }

  const normalizedEndpoint =
    `/${endpoint.replace(/^\/+/, "")}`;

  const url =
    `${BASE_URL.replace(/\/$/, "")}${normalizedEndpoint}`;

  const requestHeaders = new Headers(headers);

  const isFormData = body instanceof FormData;

  let requestBody: BodyInit | undefined;

  if (isFormData) {
    requestHeaders.delete("Content-Type");
    requestBody = body;
  } else if (body !== undefined) {
    requestHeaders.set("Content-Type", "application/json");
    requestBody = JSON.stringify(body);
  }

  async function send(token: string | null): Promise<Response> {
    const finalHeaders = new Headers(requestHeaders);

    if (token) {
      finalHeaders.set("Authorization", `Bearer ${token}`);
    }

    try {
      return await fetch(url, {
        method,
        credentials: "include",
        headers: finalHeaders,
        body: requestBody,
      });
    } catch {
      throw new ApiRequestError(
        "Network error. Please try again."
      );
    }
  }

  const generation = authGeneration;
  const initialToken = getAccessToken();

  let response = await send(initialToken);

  if (
    response.status === 401 &&
    !AUTH_ENDPOINTS.has(normalizedEndpoint) &&
    generation === authGeneration
  ) {
    const currentToken = getAccessToken();

    const refreshedToken =
      currentToken && currentToken !== initialToken
        ? currentToken
        : await refreshAccessToken();

    if (
      refreshedToken &&
      generation === authGeneration
    ) {
      response = await send(refreshedToken);
    }
  }

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;

    try {
      const errorData: unknown = await response.json();

      if (
        typeof errorData === "object" &&
        errorData !== null &&
        "message" in errorData &&
        typeof errorData.message === "string"
      ) {
        message = errorData.message;
      }
    } catch {
      // Keep the default error message.
    }

    throw new ApiRequestError(message, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const responseText = await response.text();

  if (!responseText) {
    return undefined as T;
  }

  try {
    return JSON.parse(responseText) as T;
  } catch {
    throw new ApiRequestError(
      "Invalid JSON response",
      response.status
    );
  }
}

export const api = {
  get: <T>(endpoint: string) =>
    request<T>(endpoint),

  post: <T>(endpoint: string, body?: unknown) =>
    request<T>(endpoint, { method: "POST", body }),

  patch: <T>(endpoint: string, body?: unknown) =>
    request<T>(endpoint, { method: "PATCH", body }),

  delete: <T>(endpoint: string) =>
    request<T>(endpoint, { method: "DELETE" }),
};