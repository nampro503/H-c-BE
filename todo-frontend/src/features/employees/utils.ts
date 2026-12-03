import dayjs from "dayjs";
import { AVATAR_COLORS, DEPARTMENT_COLORS } from "./constants";

const money = new Intl.NumberFormat("vi-VN");
export const formatNumber = (n: number) => money.format(n);
export const formatMoney = (n: number) => `${money.format(n)} ₫`;

// Màu ổn định theo chuỗi: cùng một phòng ban / người luôn ra cùng một màu
export const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

export const departmentColor = (d: string) => DEPARTMENT_COLORS[hash(d) % DEPARTMENT_COLORS.length];
export const avatarColor = (name: string) => AVATAR_COLORS[hash(name) % AVATAR_COLORS.length];

export const initials = (name: string) =>
  name
    .split(" ")
    .slice(-2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

// "2 năm 3 tháng", "5 tháng", "Dưới 1 tháng"
export function tenure(joinedAt: string): string {
  const now = dayjs();
  const start = dayjs(joinedAt);
  const years = now.diff(start, "year");
  const months = now.diff(start, "month") % 12;
  if (years === 0 && months === 0) return "Dưới 1 tháng";
  return [years > 0 ? `${years} năm` : "", months > 0 ? `${months} tháng` : ""].filter(Boolean).join(" ");
}
