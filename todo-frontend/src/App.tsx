import { QueryClientProvider } from "@tanstack/react-query";
import { App as AntdApp, ConfigProvider, theme } from "antd";
import viVN from "antd/locale/vi_VN";
import { BrowserRouter } from "react-router";
import AuthProvider from "./features/auth/AuthProvider";
import { useDarkMode } from "./hooks/useDarkMode";
import { queryClient } from "./lib/queryClient";
import AppRoutes from "./routes/AppRoutes";

export default function App() {
  const dark = useDarkMode();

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
          <BrowserRouter>
            <AuthProvider>
              <AppRoutes />
            </AuthProvider>
          </BrowserRouter>
        </QueryClientProvider>
      </AntdApp>
    </ConfigProvider>
  );
}
