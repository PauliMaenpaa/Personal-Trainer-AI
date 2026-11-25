import { requestJson } from "./client";

interface HealthResponse {
  status: string;
}

export async function checkBackendHealth(): Promise<void> {
  const response = await requestJson<HealthResponse>("/api/health");
  if (response.status !== "ok") {
    throw new Error("The backend health check returned an unexpected response.");
  }
}
