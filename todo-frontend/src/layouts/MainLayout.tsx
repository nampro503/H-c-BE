import { Button, Flex, Menu, Typography } from "antd";
import { CheckSquareOutlined, LogoutOutlined, TeamOutlined } from "@ant-design/icons";
import { Outlet, useLocation, useNavigate } from "react-router";
import { useAuth } from "../features/auth/context";

const ITEMS = [
  { key: "/employees", label: "Nhân viên", icon: <TeamOutlined /> },
  { key: "/todos", label: "Công việc", icon: <CheckSquareOutlined /> },
];

export default function MainLayout() {
  const auth = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const selected = ITEMS.find((i) => pathname.startsWith(i.key))?.key;

  return (
    <div style={{ textAlign: "left", padding: "16px 24px 32px" }}>
      <Flex justify="space-between" align="center" wrap gap={12} style={{ marginBottom: 20 }}>
        <Flex align="center" gap={16} wrap>
          <Typography.Title level={3} style={{ margin: 0 }}>
            HocBE
          </Typography.Title>
          <Menu
            mode="horizontal"
            selectedKeys={selected ? [selected] : []}
            items={ITEMS}
            onClick={({ key }) => navigate(key)}
            style={{ minWidth: 260, borderBottom: "none", background: "transparent" }}
          />
        </Flex>
        <Button icon={<LogoutOutlined />} onClick={auth.logout}>
          Đăng xuất
        </Button>
      </Flex>
      <Outlet />
    </div>
  );
}
