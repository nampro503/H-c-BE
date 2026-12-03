export interface Todo {
  id: number;
  title: string;
  completed: boolean;
  categoryId: number | null;
  categoryName: string | null;
}

export interface Category {
  id: number;
  name: string;
}

export interface TodoPage {
  data: Todo[];
  page: number;
  limit: number;
  total: number;
}

export interface TodoListParams {
  search: string;
  completed: "" | "true" | "false";
  categoryId: string;
  page: number;
  limit: number;
}
