import type { Dashboard, Location, Shuttle, User } from "./types";

export const API_BASE_URL = __WMS_API_BASE_URL__.replace(/\/+$/, "");

export class ApiError extends Error {
  status: number;
  payload: unknown;

  constructor(message: string, status: number, payload: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.payload = payload;
  }
}

function messageFromPayload(payload: unknown): string {
  if (typeof payload === "string") return payload;
  if (payload && typeof payload === "object") {
    const record = payload as Record<string, unknown>;
    if (typeof record.detail === "string") return record.detail;
    for (const [field, value] of Object.entries(record)) {
      if (Array.isArray(value) && typeof value[0] === "string") {
        return field + ": " + value[0];
      }
      if (typeof value === "string") return field + ": " + value;
    }
  }
  return "The request could not be completed.";
}

export async function request<T>(
  path: string,
  token?: string | null,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) headers.set("Authorization", "Token " + token);

  let response: Response;
  try {
    response = await fetch(API_BASE_URL + path, { ...options, headers });
  } catch {
    throw new ApiError("The API could not be reached. Check that the service is running.", 0, null);
  }

  if (response.status === 204) return undefined as T;
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(messageFromPayload(payload), response.status, payload);
  }
  return payload as T;
}

export const api = {
  login: (username: string, password: string) =>
    request<{ token: string; user: User }>("/api/auth/login/", null, {
      method: "POST",
      body: JSON.stringify({ username, password }),
    }),
  me: (token: string) => request<User>("/api/auth/me/", token),
  logout: (token: string) =>
    request<void>("/api/auth/logout/", token, { method: "POST" }),
  map: (token: string) => request<Location[]>("/api/warehouse/map/", token),
  load: (
    token: string,
    input: {
      pallet_number: string;
      barcode: string;
      product_name: string;
      quantity: number;
      destination: string;
    },
  ) =>
    request("/api/warehouse/load/", token, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  unload: (token: string, location_code: string) =>
    request("/api/warehouse/unload/", token, {
      method: "POST",
      body: JSON.stringify({ location_code }),
    }),
  dashboard: (token: string) => request<Dashboard>("/api/dashboard/", token),
  shuttle: (token: string) => request<Shuttle>("/api/shuttle/", token),
  users: (token: string) => request<User[]>("/api/users/", token),
  createUser: (
    token: string,
    input: { username: string; password: string; role: "auditor" | "technician" },
  ) =>
    request<User>("/api/users/", token, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  updateUserRole: (token: string, userId: number, role: "auditor" | "technician") =>
    request<User>("/api/users/" + userId + "/", token, {
      method: "PATCH",
      body: JSON.stringify({ role }),
    }),
  resetPassword: (token: string, userId: number, password: string) =>
    request("/api/users/" + userId + "/reset-password/", token, {
      method: "POST",
      body: JSON.stringify({ password }),
    }),
  deleteUser: (token: string, userId: number) =>
    request<void>("/api/users/" + userId + "/", token, { method: "DELETE" }),
};

