export type AuthMode = "sign-in" | "create-account";

export interface AuthFormValues {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  rememberMe: boolean;
}

export interface AuthFieldErrors {
  firstName?: string;
  lastName?: string;
  email?: string;
  password?: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  plan: string;
}
