import type { Todo, TodoListParams } from "./types";
import { useMemo, useState } from "react";
import { useDebounce } from "../../hooks/useDebounce";
import {
  useCategories,
  useTodoList,
  useTodoMutations,
} from "./hooks";

export default function TodoPage() {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(5);
  const [searchInput, setSearchInput] = useState("");
  const search = useDebounce(searchInput.trim(), 300);
  const [completed, setCompleted] = useState<"" | "true" | "false">("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [newCategoryId, setNewCategoryId] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [title, setTitle] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [actionError, setActionError] = useState("");

  const params = useMemo<TodoListParams>(
    () => ({ search, completed, categoryId: categoryFilter, page, limit }),
    [search, completed, categoryFilter, page, limit],
  );
  const list = useTodoList(params);
  const categories = useCategories();
  const m = useTodoMutations();

  const todos = list.data?.data ?? [];
  const total = list.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const from = total === 0 ? 0 : (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);
  const categoryList = categories.data ?? [];

  // Chạy một thao tác ghi, hiện lỗi nếu có. Danh sách tự làm mới nhờ invalidate trong hook.
  async function act(fn: () => Promise<unknown>) {
    setActionError("");
    try {
      await fn();
    } catch (err) {
      setActionError((err as Error).message);
    }
  }

  const add = () =>
    act(async () => {
      await m.create.mutateAsync({
        title,
        categoryId: newCategoryId ? Number(newCategoryId) : null,
      });
      setTitle("");
    });

  const addCategory = () =>
    act(async () => {
      await m.createCategory.mutateAsync(categoryName);
      setCategoryName("");
    });

  const removeCategory = (id: number) =>
    act(async () => {
      await m.removeCategory.mutateAsync(id);
      if (categoryFilter === String(id)) setCategoryFilter("");
      if (newCategoryId === String(id)) setNewCategoryId("");
    });

  const toggle = (t: Todo) => act(() => m.update.mutateAsync({ id: t.id, completed: !t.completed }));

  const saveEdit = (id: number) =>
    act(async () => {
      await m.update.mutateAsync({ id, title: editTitle });
      setEditingId(null);
    });

  const remove = (id: number) =>
    act(async () => {
      await m.remove.mutateAsync(id);
      // Xóa dòng cuối của trang cuối thì lùi về trang trước
      if (todos.length === 1 && page > 1) setPage(page - 1);
    });

  const error = actionError || (list.isError ? (list.error as Error).message : "");
  const busy = list.isFetching || m.create.isPending || m.update.isPending || m.remove.isPending;

  return (
    <div>
      <div>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Việc cần làm" />
        <select value={newCategoryId} onChange={(e) => setNewCategoryId(e.target.value)}>
          <option value="">Không danh mục</option>
          {categoryList.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <button onClick={add} disabled={m.create.isPending}>
          {m.create.isPending ? "Đang thêm..." : "Thêm"}
        </button>
      </div>

      <div>
        <input
          value={categoryName}
          onChange={(e) => setCategoryName(e.target.value)}
          placeholder="Danh mục mới"
        />
        <button onClick={addCategory} disabled={m.createCategory.isPending}>
          Thêm danh mục
        </button>
        {categoryList.map((c) => (
          <span key={c.id} style={{ marginLeft: 8 }}>
            {c.name} <button onClick={() => removeCategory(c.id)}>x</button>
          </span>
        ))}
      </div>

      <select
        value={categoryFilter}
        onChange={(e) => {
          setCategoryFilter(e.target.value);
          setPage(1);
        }}
      >
        <option value="">Mọi danh mục</option>
        {categoryList.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>

      <select
        value={completed}
        onChange={(e) => {
          setCompleted(e.target.value as "" | "true" | "false");
          setPage(1);
        }}
      >
        <option value="">Tất cả</option>
        <option value="false">Chưa xong</option>
        <option value="true">Đã xong</option>
      </select>

      <input
        type="search"
        value={searchInput}
        onChange={(e) => {
          setSearchInput(e.target.value);
          setPage(1);
        }}
        placeholder="Tìm theo tiêu đề..."
      />

      {error && <p style={{ color: "red" }}>{error}</p>}

      {list.isPending && <p>Đang tải...</p>}
      {!list.isPending && todos.length === 0 && (
        <p>
          {search || completed || categoryFilter
            ? "Không có công việc nào khớp bộ lọc."
            : "Chưa có công việc nào."}
        </p>
      )}

      <ul style={{ opacity: busy ? 0.6 : 1 }}>
        {todos.map((t) => (
          <li key={t.id}>
            {editingId === t.id ? (
              <>
                <input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
                <button onClick={() => saveEdit(t.id)}>Lưu</button>
                <button onClick={() => setEditingId(null)}>Hủy</button>
              </>
            ) : (
              <>
                <span
                  onClick={() => toggle(t)}
                  style={{
                    textDecoration: t.completed ? "line-through" : "none",
                    cursor: "pointer",
                  }}
                >
                  {t.title}
                </span>
                {t.categoryName && <em> [{t.categoryName}]</em>}
                <button
                  onClick={() => {
                    setEditingId(t.id);
                    setEditTitle(t.title);
                  }}
                >
                  Sửa
                </button>
                <button onClick={() => remove(t.id)}>Xóa</button>
              </>
            )}
          </li>
        ))}
      </ul>

      <div>
        <button disabled={page <= 1} onClick={() => setPage(1)}>
          «
        </button>
        <button disabled={page <= 1} onClick={() => setPage(page - 1)}>
          Trước
        </button>
        <span>
          {" "}
          Trang {page} / {totalPages}{" "}
        </span>
        <button disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
          Sau
        </button>
        <button disabled={page >= totalPages} onClick={() => setPage(totalPages)}>
          »
        </button>

        <select
          value={limit}
          onChange={(e) => {
            setLimit(Number(e.target.value));
            setPage(1);
          }}
        >
          {[5, 10, 20, 50].map((n) => (
            <option key={n} value={n}>
              {n} / trang
            </option>
          ))}
        </select>

        <span>
          {" "}
          Hiển thị {from}–{to} / {total}
        </span>
      </div>
    </div>
  );
}
