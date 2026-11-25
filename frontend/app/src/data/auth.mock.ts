import type { AuthFormValues, AuthUser } from "../types/auth";

const demoUser: AuthUser = {
  id: "demo-user",
  name: "Alex Morgan",
  email: "alex@example.com",
  plan: "Pro Plan",
};

export function authenticateWithMock(values: AuthFormValues): AuthUser {
  return {
    ...demoUser,
    name: values.name.trim() || demoUser.name,
    email: values.email.trim(),
  };
}
