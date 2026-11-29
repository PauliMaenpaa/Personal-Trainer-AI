import { getAuthToken } from "../features/auth/session";
import { requestJson } from "./client";

export async function requestAuthenticatedJson<T>(
  path: string,
  options: RequestInit = {},
  authErrorMessage = "Your session has expired. Sign in again.",
): Promise<T> {
  const token = getAuthToken();
  if (!token) {
    throw new Error(authErrorMessage);
  }

  const headers = new Headers(options.headers);
  headers.set("Authorization", `Bearer ${token}`);
  return requestJson<T>(path, { ...options, headers });
}
