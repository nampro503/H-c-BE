import { Navigate, Route, Routes } from "react-router";
import { EmployeeDetailPage, EmployeesPage } from "../features/employees";
import TodoPage from "../features/todos/TodoPage";
import MainLayout from "../layouts/MainLayout";
import NotFoundPage from "../pages/NotFoundPage";
import LoginRoute from "./LoginRoute";
import ProtectedRoute from "./ProtectedRoute";

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginRoute />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<MainLayout />}>
          <Route index element={<Navigate to="/employees" replace />} />
          <Route path="employees" element={<EmployeesPage />}>
            <Route path=":id" element={<EmployeeDetailPage />} />
          </Route>
          <Route path="todos" element={<TodoPage />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
