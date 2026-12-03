import { Navigate, useLocation } from "react-router";
import LoginPage from "../features/auth/LoginPage";
import { useSession } from "../features/auth/context";

// Đã đăng nhập thì không cần thấy trang đăng nhập nữa
export default function LoginRoute() {
  const { auth, signIn } = useSession();
  const from = (useLocation().state as { from?: string } | null)?.from;

  if (auth) return <Navigate to={from ?? "/employees"} replace />;
  return <LoginPage onTokens={signIn} />;
}
