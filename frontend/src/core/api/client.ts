import { auth } from "@/core/firebase/firebase";

const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:4000/api/v1").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  skipAuth?: boolean;
  retries?: number;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, skipAuth = false, retries = 0, headers = {}, ...rest } = options;
  const reqHeaders: Record<string, string> = {
    Accept: "application/json",
    ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
    ...(headers as Record<string, string>)
  };

  if (!skipAuth && auth.currentUser) {
    const token = await auth.currentUser.getIdToken();
    reqHeaders.Authorization = `Bearer ${token}`;
  }

  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetch(`${API_BASE}${path}`, {
        ...rest,
        headers: reqHeaders,
        body: body !== undefined ? JSON.stringify(body) : undefined
      });

      if (response.status === 204) {
        return undefined as T;
      }

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new ApiError(
          response.status,
          data?.error?.code || "REQUEST_FAILED",
          data?.error?.message || `HTTP ${response.status}`,
          data?.error?.details
        );
      }
      return data as T;
    } catch (err) {
      lastError = err;
      if (err instanceof ApiError && err.status < 500) {
        throw err;
      }
      if (attempt < retries) {
        await new Promise((resolve) => setTimeout(resolve, 1000 * 2 ** attempt));
      }
    }
  }
  throw lastError;
}

export const api = {
  get: <T>(path: string, opts?: RequestOptions) => apiRequest<T>(path, { ...opts, method: "GET" }),
  post: <T>(path: string, body?: unknown, opts?: RequestOptions) =>
    apiRequest<T>(path, { ...opts, method: "POST", body }),
  put: <T>(path: string, body?: unknown, opts?: RequestOptions) =>
    apiRequest<T>(path, { ...opts, method: "PUT", body }),
  patch: <T>(path: string, body?: unknown, opts?: RequestOptions) =>
    apiRequest<T>(path, { ...opts, method: "PATCH", body }),
  delete: <T>(path: string, opts?: RequestOptions) =>
    apiRequest<T>(path, { ...opts, method: "DELETE" })
};
