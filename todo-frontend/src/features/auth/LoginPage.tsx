import { useState } from "react";
import { Alert, Button, Card, Flex, Form, Grid, Input, Segmented, Spin, Typography } from "antd";
import {
  CheckCircleFilled,
  LockOutlined,
  MailOutlined,
  SafetyCertificateOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import { publicApi } from "../../lib/api";
import type { Tokens } from "./types";

type Mode = "login" | "register";

interface FormValues {
  email: string;
  password: string;
  confirm?: string;
}

const FEATURES = [
  { icon: <TeamOutlined />, text: "Quản lý danh sách nhân viên trực quan" },
  { icon: <CheckCircleFilled />, text: "Theo dõi công việc theo danh mục" },
  { icon: <SafetyCertificateOutlined />, text: "Đăng nhập an toàn với token tự làm mới" },
];

// fetch báo lỗi mạng bằng TypeError("Failed to fetch"), đổi thành câu dễ hiểu
function friendlyError(err: unknown): string {
  if (err instanceof TypeError) {
    return "Không kết nối được máy chủ. Hãy kiểm tra backend đã chạy chưa.";
  }
  return (err as Error).message || "Có lỗi xảy ra, vui lòng thử lại";
}

export default function LoginPage({ onTokens }: { onTokens: (t: Tokens) => void }) {
  const [mode, setMode] = useState<Mode>("login");
  const [form] = Form.useForm<FormValues>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const screens = Grid.useBreakpoint();
  const isRegister = mode === "register";

  async function onFinish({ email, password }: FormValues) {
    setError("");
    setLoading(true);
    try {
      onTokens(await publicApi<Tokens>(`/auth/${mode}`, { email: email.trim(), password }));
      // Thành công: trang này sẽ được thay thế nên giữ nguyên trạng thái loading, tránh nháy
    } catch (err) {
      setError(friendlyError(err));
      setLoading(false);
    }
  }

  function switchMode(next: Mode) {
    setMode(next);
    setError("");
    form.resetFields(["password", "confirm"]);
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        overflowY: "auto",
        zIndex: 10,
        backgroundImage: "url(/login-bg.svg)",
        backgroundSize: "cover",
        backgroundPosition: "center",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
        boxSizing: "border-box",
        textAlign: "left",
      }}
    >
      <Flex
        align="center"
        justify="center"
        gap={64}
        style={{ width: "100%", maxWidth: 1080 }}
      >
        {screens.lg && (
          <div style={{ flex: 1, color: "#fff", maxWidth: 480 }}>
            <Typography.Title level={1} style={{ color: "#fff", marginTop: 0, fontSize: 44 }}>
              HocBE
            </Typography.Title>
            <Typography.Paragraph style={{ color: "rgba(255,255,255,0.85)", fontSize: 18 }}>
              Nền tảng quản lý nhân sự và công việc gọn nhẹ cho đội nhóm của bạn.
            </Typography.Paragraph>
            <Flex vertical gap={16} style={{ marginTop: 32 }}>
              {FEATURES.map((f) => (
                <Flex key={f.text} align="center" gap={12} style={{ fontSize: 16 }}>
                  <span
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 10,
                      background: "rgba(255,255,255,0.18)",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {f.icon}
                  </span>
                  <span>{f.text}</span>
                </Flex>
              ))}
            </Flex>
          </div>
        )}

        <Spin spinning={loading} description="Đang xử lý..." size="large" classNames={{ root: "login-spin" }}>
          <Card
            variant="borderless"
            style={{
              width: screens.sm ? 420 : "100%",
              maxWidth: "100%",
              borderRadius: 16,
              boxShadow: "0 24px 60px rgba(15, 12, 60, 0.35)",
            }}
            styles={{ body: { padding: screens.sm ? 32 : 24 } }}
          >
            <Typography.Title level={3} style={{ marginTop: 0, marginBottom: 4 }}>
              {isRegister ? "Tạo tài khoản" : "Chào mừng trở lại"}
            </Typography.Title>
            <Typography.Paragraph type="secondary" style={{ marginBottom: 20 }}>
              {isRegister
                ? "Điền thông tin bên dưới để bắt đầu sử dụng."
                : "Đăng nhập để tiếp tục làm việc."}
            </Typography.Paragraph>

            <Segmented<Mode>
              block
              value={mode}
              onChange={switchMode}
              disabled={loading}
              options={[
                { value: "login", label: "Đăng nhập" },
                { value: "register", label: "Đăng ký" },
              ]}
              style={{ marginBottom: 24 }}
            />

            {error && (
              <Alert
                type="error"
                showIcon
                closable={{ onClose: () => setError("") }}
                title={error}
                style={{ marginBottom: 16 }}
              />
            )}

            <Form<FormValues>
              form={form}
              layout="vertical"
              requiredMark={false}
              disabled={loading}
              onFinish={onFinish}
              onValuesChange={() => error && setError("")}
              autoComplete="on"
            >
              <Form.Item
                label="Email"
                name="email"
                validateTrigger="onBlur"
                rules={[
                  { required: true, message: "Vui lòng nhập email" },
                  { type: "email", message: "Email không đúng định dạng" },
                ]}
              >
                <Input
                  size="large"
                  prefix={<MailOutlined />}
                  placeholder="ten@congty.vn"
                  autoComplete="email"
                  inputMode="email"
                />
              </Form.Item>

              <Form.Item
                label="Mật khẩu"
                name="password"
                validateTrigger="onBlur"
                rules={[
                  { required: true, message: "Vui lòng nhập mật khẩu" },
                  { min: 6, message: "Mật khẩu cần ít nhất 6 ký tự" },
                ]}
              >
                <Input.Password
                  size="large"
                  prefix={<LockOutlined />}
                  placeholder="Ít nhất 6 ký tự"
                  autoComplete={isRegister ? "new-password" : "current-password"}
                />
              </Form.Item>

              {isRegister && (
                <Form.Item
                  label="Nhập lại mật khẩu"
                  name="confirm"
                  dependencies={["password"]}
                  validateTrigger="onBlur"
                  rules={[
                    { required: true, message: "Vui lòng nhập lại mật khẩu" },
                    ({ getFieldValue }) => ({
                      validator: (_, value) =>
                        !value || getFieldValue("password") === value
                          ? Promise.resolve()
                          : Promise.reject(new Error("Mật khẩu nhập lại không khớp")),
                    }),
                  ]}
                >
                  <Input.Password
                    size="large"
                    prefix={<LockOutlined />}
                    placeholder="Nhập lại mật khẩu"
                    autoComplete="new-password"
                  />
                </Form.Item>
              )}

              <Button
                type="primary"
                htmlType="submit"
                size="large"
                block
                loading={loading}
                style={{ marginTop: 8, height: 46 }}
              >
                {loading ? "Đang xử lý..." : isRegister ? "Tạo tài khoản" : "Đăng nhập"}
              </Button>
            </Form>

            <Typography.Paragraph
              type="secondary"
              style={{ textAlign: "center", margin: "20px 0 0" }}
            >
              {isRegister ? "Đã có tài khoản? " : "Chưa có tài khoản? "}
              <Typography.Link
                onClick={() => !loading && switchMode(isRegister ? "login" : "register")}
              >
                {isRegister ? "Đăng nhập" : "Đăng ký ngay"}
              </Typography.Link>
            </Typography.Paragraph>
          </Card>
        </Spin>
      </Flex>
    </div>
  );
}
