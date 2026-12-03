import { QueryClient } from "@tanstack/react-query";
import { ApiError } from "./api";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000, // trong 30 giây dữ liệu coi là còn mới, không gọi lại API
      refetchOnWindowFocus: false,
      // Lỗi 4xx (sai dữ liệu, không có quyền, không tìm thấy) thử lại cũng vô ích.
      // Chỉ thử lại 1 lần với lỗi mạng hoặc lỗi server.
      retry: (failureCount, error) =>
        !(error instanceof ApiError && error.status < 500) && failureCount < 1,
    },
    mutations: { retry: false },
  },
});
