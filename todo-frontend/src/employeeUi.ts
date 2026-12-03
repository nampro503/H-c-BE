import type { EmployeeStatus } from "./hooks/useEmployees";

export const STATUS_META: Record<
  EmployeeStatus,
  { label: string; badge: "success" | "warning" | "error" }
> = {
  active: { label: "Đang làm việc", badge: "success" },
  on_leave: { label: "Nghỉ phép", badge: "warning" },
  resigned: { label: "Đã nghỉ việc", badge: "error" },
};

export const DEPARTMENT_COLORS = ["blue", "geekblue", "purple", "magenta", "volcano", "cyan"];
export const AVATAR_COLORS = ["#1677ff", "#722ed1", "#eb2f96", "#fa8c16", "#13c2c2", "#52c41a", "#f5222d"];

const money = new Intl.NumberFormat("vi-VN");
export const formatNumber = (n: number) => money.format(n);
export const formatMoney = (n: number) => `${money.format(n)} ₫`;

// Màu ổn định theo chuỗi: cùng một phòng ban / người luôn ra cùng một màu
export const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

export const departmentColor = (d: string) => DEPARTMENT_COLORS[hash(d) % DEPARTMENT_COLORS.length];

export const initials = (name: string) =>
  name
    .split(" ")
    .slice(-2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
