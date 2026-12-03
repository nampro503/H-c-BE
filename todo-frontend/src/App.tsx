import { useCallback, useEffect, useMemo, useState } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { App as AntdApp, Button, ConfigProvider, Flex, Segmented, Space, Typography, theme } from "antd";
import viVN from "antd/locale/vi_VN";
import { CheckSquareOutlined, LogoutOutlined, TeamOutlined } from "@ant-design/icons";
import { loadTokens, request, saveTokens, type Auth, type Tokens } from "./api";
import { AuthContext } from "./auth";
import EmployeesPage from "./EmployeesPage";
import LoginPage from "./LoginPage";
import { queryClient } from "./queryClient";
import TodoPage from "./TodoPage";

// Theo dõi chế độ sáng/tối của hệ điều hành để antd đổi theme theo
function useDarkMode() {
  const [dark, setDark] = useState(() => window.matchMedia("(prefers-color-scheme: dark)").matches);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (e: MediaQueryListEvent) => setDark(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return dark;
}

type View = "todos" | "employees";

export default function App() {
  const [tokens, setTokensState] = useState<Tokens | null>(loadTokens);
  const [view, setView] = useState<View>("employees");
  const dark = useDarkMode();

  const setTokens = useCallback((t: Tokens | null) => {
    saveTokens(t);
    setTokensState(t);
    // Đăng xuất hoặc phiên hết hạn: xóa toàn bộ cache để người đăng nhập sau không thấy dữ liệu cũ
    if (!t) queryClient.clear();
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

  const auth = useMemo<Auth | null>(
    () => (tokens ? { tokens, setTokens, logout } : null),
    [tokens, setTokens, logout],
  );

  return (
    <ConfigProvider
      locale={viVN}
      theme={{
        algorithm: dark ? theme.darkAlgorithm : theme.defaultAlgorithm,
        token: { colorPrimary: "#6d4aff", colorLink: "#6d4aff", borderRadius: 8 },
      }}
    >
      <AntdApp>
        <QueryClientProvider client={queryClient}>
          {auth ? (
            <AuthContext.Provider value={auth}>
              <div style={{ textAlign: "left", padding: "16px 24px 32px" }}>
                <Flex justify="space-between" align="center" wrap gap={12} style={{ marginBottom: 20 }}>
                  <Space size={16} wrap>
                    <Typography.Title level={3} style={{ margin: 0 }}>
                      HocBE
                    </Typography.Title>
                    <Segmented<View>
                      value={view}
                      onChange={setView}
                      options={[
                        { value: "employees", label: "Nhân viên", icon: <TeamOutlined /> },
                        { value: "todos", label: "Công việc", icon: <CheckSquareOutlined /> },
                      ]}
                    />
                  </Space>
                  <Button icon={<LogoutOutlined />} onClick={auth.logout}>
                    Đăng xuất
                  </Button>
                </Flex>
                {view === "employees" ? <EmployeesPage /> : <TodoPage />}
              </div>
            </AuthContext.Provider>
          ) : (
            <LoginPage onTokens={setTokens} />
          )}
        </QueryClientProvider>
      </AntdApp>
    </ConfigProvider>
  );
}
