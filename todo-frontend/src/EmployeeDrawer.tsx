import { Alert, Badge, Button, Descriptions, Drawer, Flex, Skeleton, Tag, Typography } from "antd";
import { ReloadOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import { ApiError } from "./api";
import { EmployeeAvatar } from "./EmployeeAvatar";
import { departmentColor, formatMoney, STATUS_META } from "./employeeUi";
import { useEmployee, type Employee } from "./hooks/useEmployees";

// "2 năm 3 tháng", "5 tháng", "Dưới 1 tháng"
function tenure(joinedAt: string): string {
  const now = dayjs();
  const start = dayjs(joinedAt);
  const years = now.diff(start, "year");
  const months = now.diff(start, "month") % 12;
  if (years === 0 && months === 0) return "Dưới 1 tháng";
  return [years > 0 ? `${years} năm` : "", months > 0 ? `${months} tháng` : ""].filter(Boolean).join(" ");
}

interface Props {
  id: number | null;
  preview?: Employee; // dòng đã có trong danh sách, dùng để hiện ngay trong lúc chờ server
  onClose: () => void;
}

export default function EmployeeDrawer({ id, preview, onClose }: Props) {
  const query = useEmployee(id, preview);
  const e = query.data;

  return (
    <Drawer
      open={id !== null}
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
