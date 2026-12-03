import type { EmployeeListParams } from "./types";

export const EMPLOYEE_STATUS_KEYS = ["active", "on_leave", "resigned"] as const;
export const EMPLOYEE_SORT_KEYS = ["code", "fullName", "department", "salary", "joinedAt", "status"] as const;

export const STATUS_META: Record<
  (typeof EMPLOYEE_STATUS_KEYS)[number],
  { label: string; badge: "success" | "warning" | "error" }
> = {
  active: { label: "Đang làm việc", badge: "success" },
  on_leave: { label: "Nghỉ phép", badge: "warning" },
  resigned: { label: "Đã nghỉ việc", badge: "error" },
};

export const DEPARTMENT_COLORS = ["blue", "geekblue", "purple", "magenta", "volcano", "cyan"];
export const AVATAR_COLORS = ["#1677ff", "#722ed1", "#eb2f96", "#fa8c16", "#13c2c2", "#52c41a", "#f5222d"];

export const PAGE_SIZE_OPTIONS = [5, 10, 20, 50];

export const DEFAULT_EMPLOYEE_PARAMS: EmployeeListParams = {
  search: "",
  sortBy: "code",
  sortOrder: "asc",
  page: 1,
  limit: 10,
};

export const EMPLOYEES_PATH = "/employees";
