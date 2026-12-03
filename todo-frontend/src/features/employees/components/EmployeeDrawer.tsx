import { Alert, Badge, Button, Descriptions, Drawer, Flex, Skeleton, Tag, Typography } from "antd";
import { ReloadOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import { ApiError } from "../../../lib/api";
import { STATUS_META } from "../constants";
import { useEmployee } from "../hooks/useEmployees";
import type { Employee } from "../types";
import { departmentColor, formatMoney, tenure } from "../utils";
import { EmployeeAvatar } from "./EmployeeAvatar";

interface Props {
  id: number;
  preview?: Employee; // dòng đã có trong danh sách, dùng để hiện ngay trong lúc chờ server
  onClose: () => void;
}

export default function EmployeeDrawer({ id, preview, onClose }: Props) {
  const query = useEmployee(id, preview);
  const e = query.data;

  return (
    <Drawer
      open
      onClose={onClose}
      size={520}
      title="Chi tiết nhân viên"
      extra={
        <Button
          icon={<ReloadOutlined />}
          loading={query.isFetching && !query.isPlaceholderData}
          onClick={() => query.refetch()}
        >
          Tải lại
        </Button>
      }
      destroyOnHidden
    >
      {query.isError && (
        <Alert
          type="error"
          showIcon
          title={query.error instanceof ApiError && query.error.status === 404
            ? "Không tìm thấy nhân viên này (có thể đã bị xóa)"
            : (query.error as Error).message}
          action={<Button size="small" onClick={() => query.refetch()}>Thử lại</Button>}
          style={{ marginBottom: 16 }}
        />
      )}

      {!e && query.isPending && <Skeleton active avatar paragraph={{ rows: 8 }} />}

      {e && (
        <>
          <Flex align="center" gap={16} style={{ marginBottom: 24 }}>
            <EmployeeAvatar name={e.fullName} size={72} />
            <div>
              <Typography.Title level={4} style={{ margin: 0 }}>
                {e.fullName}
              </Typography.Title>
              <Typography.Text type="secondary">{e.position}</Typography.Text>
              <div style={{ marginTop: 8 }}>
                <Tag color={departmentColor(e.department)}>{e.department}</Tag>
                <Badge status={STATUS_META[e.status].badge} text={STATUS_META[e.status].label} />
              </div>
            </div>
          </Flex>

          {query.isPlaceholderData && (
            <Typography.Text type="secondary" style={{ display: "block", marginBottom: 12 }}>
              Đang cập nhật dữ liệu mới nhất...
            </Typography.Text>
          )}

          <Descriptions
            bordered
            column={1}
            size="middle"
            styles={{ label: { width: 160 } }}
            items={[
              { key: "code", label: "Mã nhân viên", children: <Typography.Text code>{e.code}</Typography.Text> },
              {
                key: "email",
                label: "Email",
                children: (
                  <Typography.Text copyable={{ text: e.email }}>
                    <a href={`mailto:${e.email}`}>{e.email}</a>
                  </Typography.Text>
                ),
              },
              {
                key: "phone",
                label: "Điện thoại",
                children: (
                  <Typography.Text copyable={{ text: e.phone }}>
                    <a href={`tel:${e.phone}`}>{e.phone}</a>
                  </Typography.Text>
                ),
              },
              { key: "department", label: "Phòng ban", children: e.department },
              { key: "position", label: "Chức vụ", children: e.position },
              {
                key: "salary",
                label: "Lương / tháng",
                children: <Typography.Text strong>{formatMoney(e.salary)}</Typography.Text>,
              },
              { key: "joinedAt", label: "Ngày vào làm", children: dayjs(e.joinedAt).format("DD/MM/YYYY") },
              ...(e.status !== "resigned"
                ? [{ key: "tenure", label: "Thâm niên", children: tenure(e.joinedAt) }]
                : []),
              {
                key: "status",
                label: "Trạng thái",
                children: <Badge status={STATUS_META[e.status].badge} text={STATUS_META[e.status].label} />,
              },
            ]}
          />
        </>
      )}
    </Drawer>
  );
}
