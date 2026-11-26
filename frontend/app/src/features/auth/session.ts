import type { AuthUser } from "../../types/auth";
import type { AuthSession } from "../../api/auth";

const USER_KEY = "pulseai.user";
const TOKEN_KEY = "pulseai.token";

function isAuthUser(value: unknown): value is AuthUser {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "string" &&
    "name" in value &&
    typeof value.name === "string" &&
    "email" in value &&
    typeof value.email === "string"
  );
}

export function saveAuthSession(session: AuthSession): void {
  sessionStorage.setItem(USER_KEY, JSON.stringify(session.user));
  sessionStorage.setItem(TOKEN_KEY, session.token);
}

export function getAuthToken(): string | null {
  return sessionStorage.getItem(TOKEN_KEY);
}

export function getAuthUser(): AuthUser | null {
  const storedUser = sessionStorage.getItem(USER_KEY);
  if (!storedUser || !sessionStorage.getItem(TOKEN_KEY)) {
    return null;
  }

  try {
    const user: unknown = JSON.parse(storedUser);
    if (isAuthUser(user)) {
      return user;
    }
  } catch (error) {
    if (!(error instanceof SyntaxError)) {
      throw error;
    }
  }

  clearAuthSession();
  return null;
}

export function clearAuthSession(): void {
  sessionStorage.removeItem(USER_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
}
