import { demoRequest } from "./demoApi";

const API_BASE = (import.meta.env.VITE_API_BASE || "").replace(/\/$/, "");
const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === "true";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (DEMO_MODE) {
    try {
      const method = (init.method || "GET").toUpperCase();
      const body = typeof init.body === "string" ? JSON.parse(init.body) : undefined;
      return await demoRequest<T>(method, path, body);
    } catch (error: any) {
      throw new ApiError(error?.message || "演示模式请求失败", Number(error?.status) || 400);
    }
  }
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      credentials: "include",
      headers: { "Content-Type": "application/json", ...(init.headers || {}) },
      ...init,
    });
  } catch {
    throw new ApiError("无法连接服务器，请检查网络后重试", 0);
  }
  let payload: any = null;
  try {
    payload = await response.json();
  } catch {
    throw new ApiError("服务器返回了无法解析的内容", response.status);
  }
  if (!response.ok || !payload?.ok) {
    throw new ApiError(payload?.error || `请求失败（${response.status}）`, response.status);
  }
  return payload.data as T;
}

export const api = {
  get<T>(path: string) {
    return request<T>(path);
  },
  post<T>(path: string, body?: unknown) {
    return request<T>(path, { method: "POST", body: JSON.stringify(body ?? {}) });
  },
  put<T>(path: string, body?: unknown) {
    return request<T>(path, { method: "PUT", body: JSON.stringify(body ?? {}) });
  },
  patch<T>(path: string, body?: unknown) {
    return request<T>(path, { method: "PATCH", body: JSON.stringify(body ?? {}) });
  },
  delete<T>(path: string) {
    return request<T>(path, { method: "DELETE" });
  },
  base: API_BASE,
};
