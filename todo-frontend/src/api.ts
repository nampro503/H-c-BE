export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

export interface Auth {
  tokens: Tokens;
  setTokens: (t: Tokens | null) => void;
  logout: () => void;
}

// Một lỗi validate của server (zod issue), dùng để gắn lỗi vào đúng ô của form
export interface FieldIssue {
  path: (string | number)[];
  message: string;
}

export class ApiError extends Error {
  status: number;
  issues: FieldIssue[];

  constructor(message: string, status: number, issues: FieldIssue[] = []) {
    super(message);
    this.status = status;
    this.issues = issues;
  }
}

// Dev: lấy từ .env.development. Khi deploy: đặt biến VITE_API_URL trên Vercel/Netlify
const API = import.meta.env.VITE_API_URL ?? "http://localhost:8000/api";

export const loadTokens = (): Tokens | null => {
  try {
    return JSON.parse(localStorage.getItem("tokens") ?? "null");
  } catch {
    return null;
  }
};

export const saveTokens = (t: Tokens | null) => {
  if (t) localStorage.setItem("tokens", JSON.stringify(t));
  else localStorage.removeItem("tokens");
};

export function request(path: string, init: RequestInit, accessToken?: string): Promise<Response> {
  return fetch(`${API}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
  });
}

async function parse<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(data.message ?? "Có lỗi xảy ra", res.status, data.errors ?? []);
  }
  return data as T;
}

// Gọi API công khai (đăng nhập / đăng ký)
export async function publicApi<T>(path: string, body: unknown): Promise<T> {
  return parse<T>(await request(path, { method: "POST", body: JSON.stringify(body) }));
}

// Refresh token chỉ dùng được một lần. Khi nhiều request cùng gặp 401 (TanStack Query gửi
// nhiều request song song), chỉ gọi refresh MỘT lần và để các request còn lại dùng chung kết quả.
let refreshing: Promise<Tokens> | null = null;

function refreshTokens(auth: Auth): Promise<Tokens> {
  refreshing ??= (async () => {
    try {
      const current = loadTokens();
      if (!current) throw new ApiError("Phiên đăng nhập đã hết hạn", 401);
      const res = await request("/auth/refresh", {
        method: "POST",
        body: JSON.stringify({ refreshToken: current.refreshToken }),
      });
      if (!res.ok) throw new ApiError("Phiên đăng nhập đã hết hạn", 401);
      const tokens: Tokens = await res.json();
      auth.setTokens(tokens);
      return tokens;
    } catch (err) {
      auth.setTokens(null);
      throw err;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

// Gọi API cần đăng nhập: gặp 401 thì refresh token rồi gọi lại đúng 1 lần
export async function api<T>(path: string, auth: Auth, init: RequestInit = {}): Promise<T> {
  // Luôn lấy token mới nhất trong localStorage, không dùng bản có thể đã cũ trong closure
  const used = loadTokens()?.accessToken ?? auth.tokens.accessToken;
  let res = await request(path, init, used);

  if (res.status === 401) {
    const latest = loadTokens()?.accessToken;
    // Nếu request khác đã refresh xong thì dùng luôn token mới, không refresh thêm lần nữa
    const next = latest && latest !== used ? latest : (await refreshTokens(auth)).accessToken;
    res = await request(path, init, next);
  }
  return parse<T>(res);
}
