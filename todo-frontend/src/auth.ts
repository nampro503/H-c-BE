import { createContext, useContext } from "react";
import type { Auth } from "./api";

// Các hook truy vấn lấy `auth` từ đây, không cần truyền qua từng component
export const AuthContext = createContext<Auth | null>(null);

export function useAuth(): Auth {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("useAuth phải dùng bên trong AuthContext.Provider");
  return auth;
}
