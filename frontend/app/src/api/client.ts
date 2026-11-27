const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();
const apiUrl =
  configuredApiUrl ||
  (import.meta.env.DEV ? "http://127.0.0.1:5000" : undefined);

if (!apiUrl) {
  throw new Error("VITE_API_URL must be set for production builds.");
}

const API_BASE_URL = apiUrl.replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function requestJson<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });
  } catch (error) {
    const detail = error instanceof Error ? `: ${error.message}` : "";
    throw new Error(
      `The API request could not be completed. Check the API URL, network connectivity, and CORS configuration at ${API_BASE_URL}${detail}`,
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error(`The API returned invalid JSON (${response.status}).`);
  }

  if (!response.ok) {
    const message =
      typeof payload === "object" &&
      payload !== null &&
      "error" in payload &&
      typeof payload.error === "string"
        ? payload.error
        : `API request failed with status ${response.status}.`;
    throw new ApiError(message, response.status);
  }

  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    throw new Error("The API response must be a JSON object.");
  }

  return payload as T;
}
