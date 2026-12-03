import { useMemo, useState } from "react";
import {
  App as AntdApp,
  Alert,
  Badge,
  Button,
  Card,
  Col,
  Flex,
  Input,
  Row,
  Select,
  Space,
  Statistic,
  Table,
  Tag,
  Typography,
} from "antd";
import type { TableColumnsType, TableProps } from "antd";
import {
  CheckCircleOutlined,
  CoffeeOutlined,
  DollarOutlined,
  EyeOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  TeamOutlined,
  UserDeleteOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import EmployeeDrawer from "./EmployeeDrawer";
import EmployeeFormModal from "./EmployeeFormModal";
import { EmployeeAvatar } from "./EmployeeAvatar";
import { departmentColor, formatMoney, formatNumber, STATUS_META } from "./employeeUi";
import { useDebounce } from "./hooks/useDebounce";
import {
  useEmployeeList,
  useEmployeeStats,
  usePrefetchEmployee,
  type Employee,
  type EmployeeListParams,
  type EmployeeSortKey,
  type EmployeeStatus,
} from "./hooks/useEmployees";

export default function EmployeesPage() {
  const { message } = AntdApp.useApp();

  const [searchInput, setSearchInput] = useState("");
  const search = useDebounce(searchInput.trim(), 300);
  const [department, setDepartment] = useState<string>();
  const [status, setStatus] = useState<EmployeeStatus>();
  const [sortBy, setSortBy] = useState<EmployeeSortKey>("code");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [formOpen, setFormOpen] = useState(false);
  const [selected, setSelected] = useState<Employee | null>(null);

  // Query key phụ thuộc vào đối tượng này, nên đổi bất kỳ bộ lọc nào là tự gọi lại API
  const params = useMemo<EmployeeListParams>(
    () => ({ search, department, status, sortBy, sortOrder, page, limit }),
    [search, department, status, sortBy, sortOrder, page, limit],
  );

  const list = useEmployeeList(params);
  const stats = useEmployeeStats();
  const prefetch = usePrefetchEmployee();

  const sortOrderFor = (key: EmployeeSortKey) =>
    sortBy === key ? (sortOrder === "asc" ? ("ascend" as const) : ("descend" as const)) : null;

  const columns: TableColumnsType<Employee> = [
    {
      title: "Nhân viên",
      dataIndex: "fullName",
      key: "fullName",
      sorter: true,
      sortOrder: sortOrderFor("fullName"),
      fixed: "left",
      width: 250,
      render: (_, e) => (
        <Space size={12}>
          <EmployeeAvatar name={e.fullName} />
          <div style={{ lineHeight: 1.3 }}>
            <Typography.Text strong>{e.fullName}</Typography.Text>
            <br />
            <Typography.Text type="secondary" style={{ fontSize: 13 }}>
              {e.email}
            </Typography.Text>
          </div>
        </Space>
      ),
    },
    {
      title: "Mã NV",
      dataIndex: "code",
      key: "code",
      sorter: true,
      sortOrder: sortOrderFor("code"),
      width: 90,
      render: (code: string) => <Typography.Text code>{code}</Typography.Text>,
    },
    {
      title: "Phòng ban",
      dataIndex: "department",
      key: "department",
      sorter: true,
      sortOrder: sortOrderFor("department"),
      width: 130,
      render: (d: string) => <Tag color={departmentColor(d)}>{d}</Tag>,
    },
    { title: "Chức vụ", dataIndex: "position", key: "position", width: 190 },
    { title: "Điện thoại", dataIndex: "phone", key: "phone", width: 120 },
    {
      title: "Lương / tháng",
      dataIndex: "salary",
      key: "salary",
      align: "right",
      sorter: true,
      sortOrder: sortOrderFor("salary"),
      width: 140,
      render: (s: number) => <Typography.Text strong>{formatMoney(s)}</Typography.Text>,
    },
    {
      title: "Ngày vào làm",
      dataIndex: "joinedAt",
      key: "joinedAt",
      sorter: true,
      sortOrder: sortOrderFor("joinedAt"),
      width: 150,
      render: (d: string) => dayjs(d).format("DD/MM/YYYY"),
    },
    {
      title: "Trạng thái",
      dataIndex: "status",
      key: "status",
      sorter: true,
      sortOrder: sortOrderFor("status"),
      fixed: "right",
      width: 140,
      render: (s: EmployeeStatus) => <Badge status={STATUS_META[s].badge} text={STATUS_META[s].label} />,
    },
    {
      title: "",
      key: "actions",
      fixed: "right",
      width: 90,
      render: (_, e) => (
        <Button type="link" icon={<EyeOutlined />} onClick={() => setSelected(e)}>
          Xem
        </Button>
      ),
    },
  ];

  const onTableChange: TableProps<Employee>["onChange"] = (pagination, _filters, sorter) => {
    const s = Array.isArray(sorter) ? sorter[0] : sorter;
    if (s?.order && s.columnKey) {
      setSortBy(s.columnKey as EmployeeSortKey);
      setSortOrder(s.order === "ascend" ? "asc" : "desc");
    } else {
      // Bấm lần thứ ba để bỏ sắp xếp: quay về mặc định
      setSortBy("code");
      setSortOrder("asc");
    }
    const sizeChanged = pagination.pageSize !== limit;
    setLimit(pagination.pageSize ?? 10);
    setPage(sizeChanged ? 1 : (pagination.current ?? 1));
  };

  const hasFilter = Boolean(searchInput || department || status);
  const resetFilters = () => {
    setSearchInput("");
    setDepartment(undefined);
    setStatus(undefined);
    setPage(1);
  };

  function onCreated(e: Employee) {
    // Xóa bộ lọc và sắp xếp theo mã giảm dần để thấy ngay nhân viên vừa thêm ở đầu danh sách
    resetFilters();
    setSortBy("code");
    setSortOrder("desc");
    message.success(`Đã thêm nhân viên ${e.fullName} (${e.code})`);
  }

  const s = stats.data;
  const card = (title: string, value: number | undefined, icon: React.ReactNode, color?: string) => (
    <Card variant="borderless">
      <Statistic
        title={title}
        value={value ?? 0}
        prefix={icon}
        styles={color ? { content: { color } } : undefined}
        loading={stats.isPending}
      />
    </Card>
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <Row gutter={[16, 16]}>
        <Col xs={12} md={8} xl={4}>{card("Tổng nhân viên", s?.total, <TeamOutlined />)}</Col>
        <Col xs={12} md={8} xl={5}>{card("Đang làm việc", s?.active, <CheckCircleOutlined />, "#52c41a")}</Col>
        <Col xs={12} md={8} xl={5}>{card("Nghỉ phép", s?.onLeave, <CoffeeOutlined />, "#faad14")}</Col>
        <Col xs={12} md={8} xl={5}>{card("Đã nghỉ việc", s?.resigned, <UserDeleteOutlined />, "#ff4d4f")}</Col>
        <Col xs={24} md={16} xl={5}>
          <Card variant="borderless">
            <Statistic
              title="Lương trung bình"
              value={s?.avgSalary ?? 0}
              prefix={<DollarOutlined />}
              suffix="₫"
              formatter={(v) => formatNumber(Number(v))}
              loading={stats.isPending}
            />
          </Card>
        </Col>
      </Row>

      <Card variant="borderless" styles={{ body: { padding: 16 } }}>
        <Flex justify="space-between" align="center" wrap gap={12} style={{ marginBottom: 16 }}>
          <Space wrap size={12}>
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder="Tìm theo tên, email, mã, số điện thoại..."
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              style={{ width: 320 }}
            />
            <Select
              allowClear
              placeholder="Phòng ban"
              value={department}
              onChange={(v) => {
                setDepartment(v);
                setPage(1);
              }}
              options={(s?.departments ?? []).map((d) => ({ value: d, label: d }))}
              style={{ width: 160 }}
            />
            <Select
              allowClear
              placeholder="Trạng thái"
              value={status}
              onChange={(v) => {
                setStatus(v);
                setPage(1);
              }}
              options={(Object.keys(STATUS_META) as EmployeeStatus[]).map((k) => ({
                value: k,
                label: STATUS_META[k].label,
              }))}
              style={{ width: 160 }}
            />
            <Button
              icon={<ReloadOutlined />}
              onClick={hasFilter ? resetFilters : () => list.refetch()}
              loading={list.isFetching && !hasFilter}
            >
              {hasFilter ? "Xóa bộ lọc" : "Tải lại"}
            </Button>
          </Space>

          <Button type="primary" icon={<PlusOutlined />} onClick={() => setFormOpen(true)}>
            Thêm nhân viên
          </Button>
        </Flex>

        {list.isError && (
          <Alert
            type="error"
            showIcon
            title={(list.error as Error).message}
            action={<Button size="small" onClick={() => list.refetch()}>Thử lại</Button>}
            style={{ marginBottom: 12 }}
          />
        )}

        <Table<Employee>
          rowKey="id"
          columns={columns}
          dataSource={list.data?.data ?? []}
          loading={list.isFetching}
          onChange={onTableChange}
          scroll={{ x: 1300 }}
          onRow={(e) => ({
            onClick: () => setSelected(e),
            // Rê chuột vào dòng là tải trước chi tiết, bấm vào sẽ hiện gần như tức thì
            onMouseEnter: () => prefetch(e.id),
            style: { cursor: "pointer" },
          })}
          pagination={{
            current: page,
            pageSize: limit,
            total: list.data?.total ?? 0,
            showSizeChanger: true,
            pageSizeOptions: [5, 10, 20, 50],
            showTotal: (total, [from, to]) => `${from}–${to} / ${total} nhân viên`,
          }}
          locale={{ emptyText: "Không có nhân viên nào khớp bộ lọc" }}
        />
      </Card>

      <EmployeeFormModal
        open={formOpen}
        departments={s?.departments ?? []}
        onClose={() => setFormOpen(false)}
        onCreated={onCreated}
      />
      <EmployeeDrawer id={selected?.id ?? null} preview={selected ?? undefined} onClose={() => setSelected(null)} />
    </div>
  );
}
