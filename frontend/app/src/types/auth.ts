export type AuthMode = "sign-in" | "create-account";

export interface AuthFormValues {
  name: string;
  email: string;
  password: string;
  rememberMe: boolean;
}

export interface AuthFieldErrors {
  name?: string;
  email?: string;
  password?: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  plan: string;
}
