import { useCallback, useEffect, useMemo, useRef, useState } from "react";

interface Todo {
  id: number;
  title: string;
  completed: boolean;
  categoryId: number | null;
  categoryName: string | null;
}

interface Category {
  id: number;
  name: string;
}

interface Page {
  data: Todo[];
  page: number;
  limit: number;
  total: number;
}

interface Tokens {
  accessToken: string;
  refreshToken: string;
}

interface Auth {
  tokens: Tokens;
  setTokens: (t: Tokens | null) => void;
  logout: () => void;
}

// Dev: lấy từ .env.development. Khi deploy: đặt biến VITE_API_URL trên Vercel/Netlify
const API = import.meta.env.VITE_API_URL ?? "http://localhost:8000/api";
const LIMIT = 5;

const loadTokens = (): Tokens | null => {
  try {
    return JSON.parse(localStorage.getItem("tokens") ?? "null");
  } catch {
    return null;
  }
};

const saveTokens = (t: Tokens | null) => {
  if (t) localStorage.setItem("tokens", JSON.stringify(t));
  else localStorage.removeItem("tokens");
};

function request(
  path: string,
  init: RequestInit,
  accessToken?: string,
): Promise<Response> {
  return fetch(`${API}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
  });
}

// Gọi API công khai (đăng nhập / đăng ký)
async function publicApi<T>(path: string, body: unknown): Promise<T> {
  const res = await request(path, {
    method: "POST",
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message ?? "Có lỗi xảy ra");
  return data;
}

// Gọi API cần đăng nhập: nếu access token hết hạn (401) thì tự refresh rồi gọi lại 1 lần
async function api<T>(
  path: string,
  auth: Auth,
  init: RequestInit = {},
): Promise<T> {
  let res = await request(path, init, auth.tokens.accessToken);

  if (res.status === 401) {
    const refreshed = await request("/auth/refresh", {
      method: "POST",
      body: JSON.stringify({ refreshToken: auth.tokens.refreshToken }),
    });
    if (!refreshed.ok) {
      auth.setTokens(null);
      throw new Error("Phiên đăng nhập đã hết hạn");
    }
    const tokens: Tokens = await refreshed.json();
    auth.setTokens(tokens);
    res = await request(path, init, tokens.accessToken);
  }

  const data = await res.json();
  if (!res.ok) throw new Error(data.message ?? "Có lỗi xảy ra");
  return data;
}

function AuthForm({ onTokens }: { onTokens: (t: Tokens) => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function submit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    try {
      onTokens(await publicApi<Tokens>(`/auth/${mode}`, { email, password }));
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <form onSubmit={submit}>
      <h1>{mode === "login" ? "Đăng nhập" : "Đăng ký"}</h1>
      <input
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <input
        type="password"
        placeholder="Mật khẩu (>= 6 ký tự)"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <button type="submit">{mode === "login" ? "Đăng nhập" : "Đăng ký"}</button>
      <button
        type="button"
        onClick={() => setMode(mode === "login" ? "register" : "login")}
      >
        {mode === "login" ? "Chưa có tài khoản?" : "Đã có tài khoản?"}
      </button>
      {error && <p style={{ color: "red" }}>{error}</p>}
    </form>
  );
}

function TodoList({ auth }: { auth: Auth }) {
  const [list, setList] = useState<Page>({
    data: [],
    page: 1,
    limit: LIMIT,
    total: 0,
  });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(5);
  const [searchInput, setSearchInput] = useState(""); // nội dung đang gõ
  const [search, setSearch] = useState(""); // giá trị đã debounce, dùng để gọi API
  const [loading, setLoading] = useState(false);
  const latestRequest = useRef(0);
  const [filter, setFilter] = useState<"" | "true" | "false">("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [newCategoryId, setNewCategoryId] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [title, setTitle] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    // Chỉ nhận kết quả của request mới nhất, tránh kết quả cũ (về chậm) ghi đè kết quả mới
    const requestId = ++latestRequest.current;
    setLoading(true);
    try {
      const q = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });
      if (filter) q.set("completed", filter);
      if (categoryFilter) q.set("categoryId", categoryFilter);
      if (search) q.set("search", search);
      const [todosPage, cats] = await Promise.all([
        api<Page>(`/todos?${q}`, auth),
        api<Category[]>("/categories", auth),
      ]);
      if (requestId !== latestRequest.current) return;

      // Xóa hết todo của trang cuối thì lùi về trang cuối còn dữ liệu
      const lastPage = Math.max(1, Math.ceil(todosPage.total / limit));
      if (todosPage.data.length === 0 && page > lastPage) {
        setPage(lastPage);
        return;
      }
      setList(todosPage);
      setCategories(cats);
      setError("");
    } catch (err) {
      if (requestId === latestRequest.current) setError((err as Error).message);
    } finally {
      if (requestId === latestRequest.current) setLoading(false);
    }
  }, [page, limit, filter, categoryFilter, search, auth]);

  useEffect(() => {
    load();
  }, [load]);

  // Debounce: chờ người dùng ngừng gõ 300ms mới gọi API
  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  async function run(fn: () => Promise<unknown>) {
    setError("");
    try {
      await fn();
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  const add = () =>
    run(async () => {
      await api("/todos", auth, {
        method: "POST",
        body: JSON.stringify({
          title,
          categoryId: newCategoryId ? Number(newCategoryId) : null,
        }),
      });
      setTitle("");
    });

  const addCategory = () =>
    run(async () => {
      await api("/categories", auth, {
        method: "POST",
        body: JSON.stringify({ name: categoryName }),
      });
      setCategoryName("");
    });

  const removeCategory = (id: number) =>
    run(async () => {
      await api(`/categories/${id}`, auth, { method: "DELETE" });
      if (categoryFilter === String(id)) setCategoryFilter("");
      if (newCategoryId === String(id)) setNewCategoryId("");
    });

  const toggle = (t: Todo) =>
    run(() =>
      api(`/todos/${t.id}`, auth, {
        method: "PUT",
        body: JSON.stringify({ completed: !t.completed }),
      }),
    );

  const saveEdit = (id: number) =>
    run(async () => {
      await api(`/todos/${id}`, auth, {
        method: "PUT",
        body: JSON.stringify({ title: editTitle }),
      });
      setEditingId(null);
    });

  const remove = (id: number) =>
    run(() => api(`/todos/${id}`, auth, { method: "DELETE" }));

  const totalPages = Math.max(1, Math.ceil(list.total / limit));
  const from = list.total === 0 ? 0 : (page - 1) * limit + 1;
  const to = Math.min(page * limit, list.total);

  return (
    <div>
      <h1>Todo</h1>
      <button onClick={auth.logout}>Đăng xuất</button>

      <div>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Việc cần làm"
        />
        <select
          value={newCategoryId}
          onChange={(e) => setNewCategoryId(e.target.value)}
        >
          <option value="">Không danh mục</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <button onClick={add}>Thêm</button>
      </div>

      <div>
        <input
          value={categoryName}
          onChange={(e) => setCategoryName(e.target.value)}
          placeholder="Danh mục mới"
        />
        <button onClick={addCategory}>Thêm danh mục</button>
        {categories.map((c) => (
          <span key={c.id} style={{ marginLeft: 8 }}>
            {c.name}{" "}
            <button onClick={() => removeCategory(c.id)}>x</button>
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
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>

      <select
        value={filter}
        onChange={(e) => {
          setFilter(e.target.value as "" | "true" | "false");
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

      {!loading && list.data.length === 0 && (
        <p>
          {search || filter || categoryFilter
            ? "Không có công việc nào khớp bộ lọc."
            : "Chưa có công việc nào."}
        </p>
      )}

      <ul style={{ opacity: loading ? 0.6 : 1 }}>
        {list.data.map((t) => (
          <li key={t.id}>
            {editingId === t.id ? (
              <>
                <input
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                />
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
          Hiển thị {from}–{to} / {list.total}
        </span>
      </div>
    </div>
  );
}

export default function App() {
  const [tokens, setTokensState] = useState<Tokens | null>(loadTokens);

  const setTokens = useCallback((t: Tokens | null) => {
    saveTokens(t);
    setTokensState(t);
  }, []);

  const logout = useCallback(() => {
    const t = loadTokens();
    // Báo server thu hồi refresh token, không cần chờ kết quả
    if (t) {
      request("/auth/logout", {
        method: "POST",
        body: JSON.stringify({ refreshToken: t.refreshToken }),
      }).catch(() => {});
    }
    setTokens(null);
  }, [setTokens]);

  // Giữ tham chiếu ổn định để useCallback/useEffect trong TodoList không chạy lại liên tục
  const auth = useMemo<Auth | null>(
    () => (tokens ? { tokens, setTokens, logout } : null),
    [tokens, setTokens, logout],
  );

  return auth ? <TodoList auth={auth} /> : <AuthForm onTokens={setTokens} />;
}
