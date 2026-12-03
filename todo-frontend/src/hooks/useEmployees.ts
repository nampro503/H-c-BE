import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { api } from "../api";
import { useAuth } from "../auth";

export type EmployeeStatus = "active" | "on_leave" | "resigned";
export type EmployeeSortKey = "code" | "fullName" | "department" | "salary" | "joinedAt" | "status";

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

export interface EmployeeListParams {
  search: string;
  department?: string;
  status?: EmployeeStatus;
  sortBy: EmployeeSortKey;
  sortOrder: "asc" | "desc";
  page: number;
  limit: number;
}

export type NewEmployee = Omit<Employee, "id" | "code">;

// Quy ước query key: ["employees", loại, tham số]. Invalidate ["employees"] sẽ làm mới tất cả.
export const employeeKeys = {
  all: ["employees"] as const,
  list: (p: EmployeeListParams) => ["employees", "list", p] as const,
  stats: ["employees", "stats"] as const,
  detail: (id: number) => ["employees", "detail", id] as const,
};

export function useEmployeeList(params: EmployeeListParams) {
  const auth = useAuth();
  return useQuery({
    queryKey: employeeKeys.list(params),
    queryFn: () => {
      const q = new URLSearchParams({
        page: String(params.page),
        limit: String(params.limit),
        sortBy: params.sortBy,
        sortOrder: params.sortOrder,
      });
      if (params.search) q.set("search", params.search);
      if (params.department) q.set("department", params.department);
      if (params.status) q.set("status", params.status);
      return api<EmployeePage>(`/employees?${q}`, auth);
    },
    // Giữ dữ liệu trang cũ trên màn hình trong lúc tải trang mới, không nháy trắng
    placeholderData: keepPreviousData,
  });
}

export function useEmployeeStats() {
  const auth = useAuth();
  return useQuery({
    queryKey: employeeKeys.stats,
    queryFn: () => api<EmployeeStats>("/employees/stats", auth),
  });
}

// `preview`: dòng đã có sẵn trong danh sách, hiển thị ngay lúc chờ bản đầy đủ từ server
export function useEmployee(id: number | null, preview?: Employee) {
  const auth = useAuth();
  return useQuery({
    queryKey: employeeKeys.detail(id ?? 0),
    queryFn: () => api<Employee>(`/employees/${id}`, auth),
    enabled: id !== null,
    placeholderData: preview,
  });
}

export function usePrefetchEmployee() {
  const auth = useAuth();
  const client = useQueryClient();
  return (id: number) =>
    client.prefetchQuery({
      queryKey: employeeKeys.detail(id),
      queryFn: () => api<Employee>(`/employees/${id}`, auth),
    });
}

export function useCreateEmployee() {
  const auth = useAuth();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: NewEmployee) =>
      api<Employee>("/employees", auth, { method: "POST", body: JSON.stringify(input) }),
    onSuccess: (created) => {
      // Danh sách và thống kê đã lỗi thời, đặt sẵn chi tiết của người vừa tạo vào cache
      client.setQueryData(employeeKeys.detail(created.id), created);
      return client.invalidateQueries({
        queryKey: employeeKeys.all,
        predicate: (q) => q.queryKey[1] !== "detail",
      });
    },
  });
}
