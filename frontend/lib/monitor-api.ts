import { apiUrl } from "@/lib/api";

export const MONITOR_LIMIT = 3;
export const AUTOMATIC_CHECK_LIMIT = 10;

export type Monitor = {
  id: string;
  name: string;
  url: string;
  intervalSeconds: number;
  automaticChecksUsed: number;
  lastStatus: string | null;
  checkedAt: string | null;
};

export type CheckResult = {
  id: string;
  monitorId: string;
  success: boolean;
  statusCode: number | null;
  latencyMs: number | null;
  checkedAt: string;
};

export type MonitorInput = { name: string; url: string; intervalSeconds: number };
export type User = { id: string; name: string; email: string };

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (!apiUrl) throw new ApiError("API address is not configured.", 0);
  let response: Response;
  try {
    response = await fetch(`${apiUrl}/api/v1${path}`, {
      ...options,
      credentials: "include",
      cache: "no-store",
      headers: { ...(options.body ? { "Content-Type": "application/json" } : {}), ...options.headers },
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw error;
    throw new ApiError("Could not reach the server. Please try again.", 0);
  }
  if (!response.ok) {
    const body = await response.json().catch(() => ({})) as { error?: string; message?: string; details?: { message: string }[] };
    throw new ApiError(body.details?.[0]?.message || body.error || body.message || "Something went wrong.", response.status);
  }
  if (response.status === 204) return undefined as T;
  const body = await response.json() as { data: T };
  return body.data;
}

const monitorPath = (id: string) => `/monitors/${encodeURIComponent(id)}`;
export const getMe = (signal?: AbortSignal) => request<User>("/auth/me", { signal });
export const logout = () => request<void>("/auth/logout", { method: "POST" });
export const getMonitors = (signal?: AbortSignal) => request<Monitor[]>("/monitors", { signal });
export const getMonitor = (id: string, signal?: AbortSignal) => request<Monitor>(monitorPath(id), { signal });
export const getChecks = (id: string, signal?: AbortSignal) => request<CheckResult[]>(`${monitorPath(id)}/checks`, { signal });
export const createMonitor = (data: MonitorInput) => request<Monitor>("/monitors", { method: "POST", body: JSON.stringify(data) });
export const updateMonitor = (id: string, data: Partial<MonitorInput>) => request<void>(monitorPath(id), { method: "PATCH", body: JSON.stringify(data) });
export const deleteMonitor = (id: string) => request<void>(monitorPath(id), { method: "DELETE" });
export const checkMonitor = (id: string) => request<{ monitor: Monitor; checkResult: CheckResult }>(`${monitorPath(id)}/check`, { method: "POST" });
