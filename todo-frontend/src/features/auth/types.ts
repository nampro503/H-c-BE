export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

export interface Auth {
  tokens: Tokens;
  setTokens: (t: Tokens | null) => void;
  logout: () => void;
}

// Trạng thái phiên đăng nhập của cả ứng dụng (auth = null nghĩa là chưa đăng nhập)
export interface Session {
  auth: Auth | null;
  signIn: (t: Tokens) => void;
}
