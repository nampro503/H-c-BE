import { createContext, useContext } from "react";
import type { Auth, Session } from "./types";

// Các hook truy vấn lấy `auth` từ đây, chỉ dùng được bên trong khu vực đã đăng nhập
export const AuthContext = createContext<Auth | null>(null);

export function useAuth(): Auth {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("useAuth phải dùng bên trong ProtectedRoute");
  return auth;
}

// Phiên đăng nhập, dùng được ở mọi nơi (kể cả trang đăng nhập)
export const SessionContext = createContext<Session | null>(null);

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession phải dùng bên trong AuthProvider");
  return session;
}
