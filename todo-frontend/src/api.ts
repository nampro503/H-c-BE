export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

export interface Auth {
  tokens: Tokens;
  setTokens: (t: Tokens | null) => void;
  logout: () => void;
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

export function request(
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
export async function publicApi<T>(path: string, body: unknown): Promise<T> {
  const res = await request(path, {
    method: "POST",
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message ?? "Có lỗi xảy ra");
  return data;
}

// Gọi API cần đăng nhập: nếu access token hết hạn (401) thì tự refresh rồi gọi lại 1 lần
export async function api<T>(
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
