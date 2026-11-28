import { createContext, useContext } from "react";
import { Navigate, Outlet } from "react-router-dom";
import type { AuthUser } from "../../types/auth";
import { getAuthUser } from "./session";

const AuthUserContext = createContext<AuthUser | null>(null);

export function useAuthUser(): AuthUser {
  const user = useContext(AuthUserContext);
  if (!user) {
    throw new Error("useAuthUser must be used within a protected route.");
  }
  return user;
}

export default function RequireAuth() {
  const user = getAuthUser();
  if (!user) {
    return <Navigate to="/" replace />;
  }

  return (
    <AuthUserContext.Provider value={user}>
      <Outlet />
    </AuthUserContext.Provider>
  );
}
