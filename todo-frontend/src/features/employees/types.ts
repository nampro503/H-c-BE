import type { Dayjs } from "dayjs";
import type { EMPLOYEE_SORT_KEYS, EMPLOYEE_STATUS_KEYS } from "./constants";

export type EmployeeStatus = (typeof EMPLOYEE_STATUS_KEYS)[number];
export type EmployeeSortKey = (typeof EMPLOYEE_SORT_KEYS)[number];
export type SortOrder = "asc" | "desc";

export interface Employee {
  id: number;
  code: string;
  fullName: string;
  email: string;
  phone: string;
  department: string;
  position: string;
  salary: number;
  status: EmployeeStatus;
  joinedAt: string;
}

export interface EmployeePage {
  data: Employee[];
  page: number;
  limit: number;
  total: number;
}

export interface EmployeeStats {
  total: number;
  active: number;
  onLeave: number;
  resigned: number;
  avgSalary: number;
  departments: string[];
}

// Bộ lọc + sắp xếp + phân trang của trang danh sách (đồng bộ với URL)
export interface EmployeeListParams {
  search: string;
  department?: string;
  status?: EmployeeStatus;
  sortBy: EmployeeSortKey;
  sortOrder: SortOrder;
  page: number;
  limit: number;
}

export type NewEmployee = Omit<Employee, "id" | "code">;

// Giá trị của form thêm mới (ngày dùng Dayjs của DatePicker)
export interface EmployeeFormValues {
  fullName: string;
  email: string;
  phone: string;
  department: string;
  position: string;
  salary: number;
  joinedAt: Dayjs;
  status: EmployeeStatus;
}

// Dữ liệu trang danh sách chia sẻ cho route con (ngăn chi tiết) qua <Outlet context>
export interface EmployeesOutletContext {
  rows: Employee[];
}
