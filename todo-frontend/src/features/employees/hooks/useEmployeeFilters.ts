import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router";
import { DEFAULT_EMPLOYEE_PARAMS as D, EMPLOYEE_SORT_KEYS, EMPLOYEE_STATUS_KEYS, PAGE_SIZE_OPTIONS } from "../constants";
import type { EmployeeListParams } from "../types";

const int = (v: string | null, fallback: number) => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : fallback;
};

// URL -> bộ lọc (giá trị lạ trên URL bị bỏ qua, quay về mặc định)
function parse(sp: URLSearchParams): EmployeeListParams {
  const status = sp.get("status");
  const sortBy = sp.get("sortBy");
  const limit = int(sp.get("limit"), D.limit);
  return {
    search: sp.get("q") ?? "",
    department: sp.get("department") || undefined,
    status: EMPLOYEE_STATUS_KEYS.find((s) => s === status),
    sortBy: EMPLOYEE_SORT_KEYS.find((k) => k === sortBy) ?? D.sortBy,
    sortOrder: sp.get("sortOrder") === "desc" ? "desc" : "asc",
    page: int(sp.get("page"), D.page),
    limit: PAGE_SIZE_OPTIONS.includes(limit) ? limit : D.limit,
  };
}

// Bộ lọc -> URL (bỏ giá trị mặc định cho URL gọn)
function serialize(p: EmployeeListParams): URLSearchParams {
  const sp = new URLSearchParams();
  if (p.search) sp.set("q", p.search);
  if (p.department) sp.set("department", p.department);
  if (p.status) sp.set("status", p.status);
  if (p.sortBy !== D.sortBy) sp.set("sortBy", p.sortBy);
  if (p.sortOrder !== D.sortOrder) sp.set("sortOrder", p.sortOrder);
  if (p.page !== D.page) sp.set("page", String(p.page));
  if (p.limit !== D.limit) sp.set("limit", String(p.limit));
  return sp;
}

// Toàn bộ bộ lọc của trang danh sách nằm trên URL: tải lại trang, nút Back, gửi link đều giữ nguyên.
export function useEmployeeFilters() {
  const [sp, setSp] = useSearchParams();
  const filters = useMemo(() => parse(sp), [sp]);

  // Đổi bộ lọc thì về trang 1, trừ khi truyền page cụ thể
  const update = useCallback(
    (patch: Partial<EmployeeListParams>) =>
      setSp((prev) => serialize({ ...parse(prev), page: 1, ...patch }), { replace: true }),
    [setSp],
  );

  const replaceAll = useCallback(
    (next: EmployeeListParams) => setSp(serialize(next), { replace: true }),
    [setSp],
  );

  return { filters, update, replaceAll };
}
