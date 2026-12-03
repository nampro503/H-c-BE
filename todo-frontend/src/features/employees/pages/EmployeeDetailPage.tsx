import { Navigate, useLocation, useNavigate, useOutletContext, useParams } from "react-router";
import EmployeeDrawer from "../components/EmployeeDrawer";
import { EMPLOYEES_PATH } from "../constants";
import type { EmployeesOutletContext } from "../types";

// Route con /employees/:id: ngăn chi tiết đè lên trang danh sách, đóng lại thì về danh sách (giữ nguyên bộ lọc)
export default function EmployeeDetailPage() {
  const { id: rawId } = useParams();
  const { search } = useLocation();
  const navigate = useNavigate();
  const { rows } = useOutletContext<EmployeesOutletContext>();

  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) return <Navigate to={`${EMPLOYEES_PATH}${search}`} replace />;

  return (
    <EmployeeDrawer
      id={id}
      preview={rows.find((e) => e.id === id)}
      onClose={() => navigate(`${EMPLOYEES_PATH}${search}`)}
    />
  );
}
