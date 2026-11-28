import { requestJson } from "./client";
import type { AuthUser } from "../types/auth";

interface ApiUser {
  id: number;
  email: string;
  first_name: string | null;
  last_name: string | null;
  created_at: string | null;
}

interface AuthApiResponse {
  token: string;
  user: ApiUser;
}

export interface AuthSession {
  token: string;
  user: AuthUser;
}

function toAuthSession(response: AuthApiResponse): AuthSession {
  const name = [response.user.first_name, response.user.last_name]
    .filter((part): part is string => Boolean(part?.trim()))
    .join(" ");

  return {
    token: response.token,
    user: {
      id: String(response.user.id),
      name: name || response.user.email,
      email: response.user.email,
    },
  };
}

export async function registerAccount(input: {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  inviteCode: string;
}): Promise<AuthSession> {
  const response = await requestJson<AuthApiResponse>(
    "/api/auth/register",
    {
      method: "POST",
      body: JSON.stringify({
        email: input.email.trim(),
        password: input.password,
        first_name: input.firstName.trim(),
        last_name: input.lastName.trim(),
        inviteCode: input.inviteCode,
      }),
    },
  );

  return toAuthSession(response);
}

export async function loginAccount(
  email: string,
  password: string,
): Promise<AuthSession> {
  const response = await requestJson<AuthApiResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: email.trim(), password }),
  });

  return toAuthSession(response);
}
