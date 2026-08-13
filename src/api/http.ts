import { sessionStore } from "../app/store";
import type { ApiErrorEnvelope, AuthResponse } from "../shared/types/api.types";

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000/api/v1").replace(/\/$/, "");

export type ApiRequestOptions = {
  method?: string;
  body?: unknown;
  headers?: HeadersInit;
  auth?: boolean;
  signal?: AbortSignal;
};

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

function createUrl(path: string): string {
  return `${apiBaseUrl}${path.startsWith("/") ? path : `/${path}`}`;
}

function isErrorEnvelope(value: unknown): value is ApiErrorEnvelope {
  if (!value || typeof value !== "object") {
    return false;
  }

  const envelope = value as Partial<ApiErrorEnvelope>;
  return typeof envelope.error?.code === "string" && typeof envelope.error.message === "string";
}

async function readJson(response: Response): Promise<unknown> {
  const text = await response.text();

  if (!text) {
    return null;
  }

  return JSON.parse(text);
}

function buildHeaders(options: ApiRequestOptions): Headers {
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");

  if (options.body !== undefined && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  if (options.auth) {
    const session = sessionStore.getSession();

    if (session) {
      headers.set("Authorization", `Bearer ${session.accessToken}`);
    }
  }

  return headers;
}

function buildBody(body: unknown): BodyInit | undefined {
  if (body === undefined) {
    return undefined;
  }

  if (body instanceof FormData) {
    return body;
  }

  return JSON.stringify(body);
}

async function refreshSession(): Promise<void> {
  const session = sessionStore.getSession();

  if (!session) {
    throw new ApiError(401, "UNAUTHORIZED", "Bạn cần đăng nhập");
  }

  const response = await fetch(createUrl("/auth/refresh"), {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ refreshToken: session.refreshToken })
  });
  const payload = await readJson(response);

  if (!response.ok) {
    sessionStore.clearSession();

    if (isErrorEnvelope(payload)) {
      throw new ApiError(response.status, payload.error.code, payload.error.message, payload.error.details);
    }

    throw new ApiError(response.status, "REFRESH_FAILED", "Phiên đăng nhập đã hết hạn");
  }

  sessionStore.setSession(payload as AuthResponse);
}

async function request<T>(path: string, options: ApiRequestOptions = {}, hasRetried = false): Promise<T> {
  const response = await fetch(createUrl(path), {
    method: options.method ?? (options.body === undefined ? "GET" : "POST"),
    headers: buildHeaders(options),
    body: buildBody(options.body),
    signal: options.signal
  });

  if (response.status === 401 && options.auth && !hasRetried) {
    await refreshSession();
    return request<T>(path, options, true);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const payload = await readJson(response);

  if (!response.ok) {
    if (isErrorEnvelope(payload)) {
      throw new ApiError(response.status, payload.error.code, payload.error.message, payload.error.details);
    }

    throw new ApiError(response.status, "HTTP_ERROR", "Có lỗi xảy ra khi gọi API");
  }

  return payload as T;
}

export const apiClient = {
  request
};
