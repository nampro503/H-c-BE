import { useCallback, useMemo, useState, type ReactNode } from "react";
import { loadTokens, request, saveTokens } from "../../lib/api";
import { queryClient } from "../../lib/queryClient";
import { SessionContext } from "./context";
import type { Auth, Session, Tokens } from "./types";

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [tokens, setTokensState] = useState<Tokens | null>(loadTokens);

  const setTokens = useCallback((t: Tokens | null) => {
    saveTokens(t);
    setTokensState(t);
    // Đăng xuất hoặc phiên hết hạn: xóa toàn bộ cache để người đăng nhập sau không thấy dữ liệu cũ
    if (!t) queryClient.clear();
  }, []);

  const logout = useCallback(() => {
    const t = loadTokens();
    // Báo server thu hồi refresh token, không cần chờ kết quả
    if (t) {
      request("/auth/logout", {
        method: "POST",
        body: JSON.stringify({ refreshToken: t.refreshToken }),
      }).catch(() => {});
    }
    setTokens(null);
  }, [setTokens]);

  const session = useMemo<Session>(() => {
    const auth: Auth | null = tokens ? { tokens, setTokens, logout } : null;
    return { auth, signIn: setTokens };
  }, [tokens, setTokens, logout]);

  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}
