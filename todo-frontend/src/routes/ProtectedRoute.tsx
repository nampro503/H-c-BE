import { Navigate, Outlet, useLocation } from "react-router";
import { AuthContext, useSession } from "../features/auth/context";

// Chưa đăng nhập -> chuyển sang /login (nhớ trang đang vào để quay lại sau khi đăng nhập)
export default function ProtectedRoute() {
  const { auth } = useSession();
  const location = useLocation();

  if (!auth) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;

  return (
    <AuthContext.Provider value={auth}>
      <Outlet />
    </AuthContext.Provider>
  );
}
