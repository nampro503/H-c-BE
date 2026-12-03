import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { api } from "../../lib/api";
import type { Category, Todo, TodoListParams, TodoPage } from "./types";
import { useAuth } from "../auth/context";

export const todoKeys = {
  all: ["todos"] as const,
  list: (p: TodoListParams) => ["todos", "list", p] as const,
  categories: ["categories"] as const,
};

export function useTodoList(params: TodoListParams) {
  const auth = useAuth();
  return useQuery({
    queryKey: todoKeys.list(params),
    queryFn: () => {
      const q = new URLSearchParams({ page: String(params.page), limit: String(params.limit) });
      if (params.search) q.set("search", params.search);
      if (params.completed) q.set("completed", params.completed);
      if (params.categoryId) q.set("categoryId", params.categoryId);
      return api<TodoPage>(`/todos?${q}`, auth);
    },
    placeholderData: keepPreviousData,
  });
}

export function useCategories() {
  const auth = useAuth();
  return useQuery({
    queryKey: todoKeys.categories,
    queryFn: () => api<Category[]>("/categories", auth),
  });
}

export function useTodoMutations() {
  const auth = useAuth();
  const client = useQueryClient();
  const refreshTodos = () => client.invalidateQueries({ queryKey: todoKeys.all });

  return {
    create: useMutation({
      mutationFn: (input: { title: string; categoryId: number | null }) =>
        api<Todo>("/todos", auth, { method: "POST", body: JSON.stringify(input) }),
      onSuccess: refreshTodos,
    }),
    update: useMutation({
      mutationFn: ({ id, ...body }: { id: number; title?: string; completed?: boolean }) =>
        api<Todo>(`/todos/${id}`, auth, { method: "PUT", body: JSON.stringify(body) }),
      onSuccess: refreshTodos,
    }),
    remove: useMutation({
      mutationFn: (id: number) => api(`/todos/${id}`, auth, { method: "DELETE" }),
      onSuccess: refreshTodos,
    }),
    createCategory: useMutation({
      mutationFn: (name: string) =>
        api<Category>("/categories", auth, { method: "POST", body: JSON.stringify({ name }) }),
      onSuccess: () => client.invalidateQueries({ queryKey: todoKeys.categories }),
    }),
    removeCategory: useMutation({
      mutationFn: (id: number) => api(`/categories/${id}`, auth, { method: "DELETE" }),
      // Xóa danh mục làm đổi nhãn của các todo thuộc về nó nên làm mới cả hai
      onSuccess: () =>
        Promise.all([
          client.invalidateQueries({ queryKey: todoKeys.categories }),
          refreshTodos(),
        ]),
    }),
  };
}
