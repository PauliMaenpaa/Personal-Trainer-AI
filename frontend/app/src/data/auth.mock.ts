import type { AuthFormValues, AuthUser } from "../types/auth";

const demoUser: AuthUser = {
  id: "demo-user",
  name: "Alex Morgan",
  email: "alex@example.com",
  plan: "Pro Plan",
};

export function authenticateWithMock(values: AuthFormValues): AuthUser {
  const name = [values.firstName.trim(), values.lastName.trim()]
    .filter(Boolean)
    .join(" ");

  return {
    ...demoUser,
    name: name || demoUser.name,
    email: values.email.trim(),
  };
}
