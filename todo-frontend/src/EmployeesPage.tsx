import { useCallback, useEffect, useRef, useState } from "react";
import {
  Avatar,
  Badge,
  Button,
  Card,
  Col,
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
  ReloadOutlined,
  SearchOutlined,
  TeamOutlined,
  CheckCircleOutlined,
  CoffeeOutlined,
  UserDeleteOutlined,
  DollarOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import { api, type Auth } from "./api";

type Status = "active" | "on_leave" | "resigned";
type SortKey = "code" | "fullName" | "department" | "salary" | "joinedAt" | "status";

interface Employee {
  id: number;
  code: string;
  fullName: string;
  email: string;
  phone: string;
  department: string;
  position: string;
  salary: number;
  status: Status;
  joinedAt: string;
}

interface EmployeePage {
  data: Employee[];
  page: number;
  limit: number;
  total: number;
}

interface Stats {
  total: number;
  active: number;
  onLeave: number;
  resigned: number;
  avgSalary: number;
  departments: string[];
}

const STATUS_META: Record<Status, { label: string; badge: "success" | "warning" | "error" }> = {
  active: { label: "Đang làm việc", badge: "success" },
  on_leave: { label: "Nghỉ phép", badge: "warning" },
  resigned: { label: "Đã nghỉ việc", badge: "error" },
};

const DEPARTMENT_COLORS = ["blue", "geekblue", "purple", "magenta", "volcano", "cyan"];
const AVATAR_COLORS = ["#1677ff", "#722ed1", "#eb2f96", "#fa8c16", "#13c2c2", "#52c41a", "#f5222d"];

const money = new Intl.NumberFormat("vi-VN");
const formatMoney = (n: number) => `${money.format(n)} ₫`;

// Màu ổn định theo chuỗi: cùng một phòng ban / người luôn ra cùng một màu
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const initials = (name: string) => name.split(" ").slice(-2).map((w) => w[0]).join("").toUpperCase();

export default function EmployeesPage({ auth }: { auth: Auth }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [result, setResult] = useState<EmployeePage>({ data: [], page: 1, limit: 10, total: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState<string>();
  const [status, setStatus] = useState<Status>();
  const [sortBy, setSortBy] = useState<SortKey>("code");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const latestRequest = useRef(0);

  useEffect(() => {
    api<Stats>("/employees/stats", auth)
      .then(setStats)
      .catch((err) => setError((err as Error).message));
  }, [auth]);

  const load = useCallback(async () => {
    // Chỉ nhận kết quả của request mới nhất
    const requestId = ++latestRequest.current;
    setLoading(true);
    try {
      const q = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        sortBy,
        sortOrder,
      });
      if (search) q.set("search", search);
      if (department) q.set("department", department);
      if (status) q.set("status", status);
      const data = await api<EmployeePage>(`/employees?${q}`, auth);
      if (requestId !== latestRequest.current) return;
      setResult(data);
      setError("");
    } catch (err) {
      if (requestId === latestRequest.current) setError((err as Error).message);
    } finally {
      if (requestId === latestRequest.current) setLoading(false);
    }
  }, [page, limit, sortBy, sortOrder, search, department, status, auth]);

  useEffect(() => {
    load();
  }, [load]);

  // Debounce ô tìm kiếm 300ms
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const sortOrderFor = (key: SortKey) =>
    sortBy === key ? (sortOrder === "asc" ? ("ascend" as const) : ("descend" as const)) : null;

  const columns: TableColumnsType<Employee> = [
    {
      title: "Nhân viên",
      dataIndex: "fullName",
      key: "fullName",
      sorter: true,
      sortOrder: sortOrderFor("fullName"),
      fixed: "left",
      width: 280,
      render: (_, e) => (
        <Space size={12}>
          <Avatar style={{ backgroundColor: AVATAR_COLORS[hash(e.fullName) % AVATAR_COLORS.length] }}>
            {initials(e.fullName)}
          </Avatar>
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
      width: 100,
      render: (code: string) => <Typography.Text code>{code}</Typography.Text>,
    },
    {
      title: "Phòng ban",
      dataIndex: "department",
      key: "department",
      sorter: true,
      sortOrder: sortOrderFor("department"),
      width: 140,
      render: (d: string) => <Tag color={DEPARTMENT_COLORS[hash(d) % DEPARTMENT_COLORS.length]}>{d}</Tag>,
    },
    { title: "Chức vụ", dataIndex: "position", key: "position", width: 200 },
    { title: "Điện thoại", dataIndex: "phone", key: "phone", width: 130 },
    {
      title: "Lương / tháng",
      dataIndex: "salary",
      key: "salary",
      align: "right",
      sorter: true,
      sortOrder: sortOrderFor("salary"),
      width: 160,
      render: (s: number) => <Typography.Text strong>{formatMoney(s)}</Typography.Text>,
    },
    {
      title: "Ngày vào làm",
      dataIndex: "joinedAt",
      key: "joinedAt",
      sorter: true,
      sortOrder: sortOrderFor("joinedAt"),
      width: 140,
      render: (d: string) => dayjs(d).format("DD/MM/YYYY"),
    },
    {
      title: "Trạng thái",
      dataIndex: "status",
      key: "status",
      sorter: true,
      sortOrder: sortOrderFor("status"),
      fixed: "right",
      width: 150,
      render: (s: Status) => <Badge status={STATUS_META[s].badge} text={STATUS_META[s].label} />,
    },
  ];

  const onTableChange: TableProps<Employee>["onChange"] = (pagination, _filters, sorter) => {
    const s = Array.isArray(sorter) ? sorter[0] : sorter;
    if (s?.order && s.columnKey) {
      setSortBy(s.columnKey as SortKey);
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
  const reset = () => {
    setSearchInput("");
    setSearch("");
    setDepartment(undefined);
    setStatus(undefined);
    setPage(1);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <Row gutter={[16, 16]}>
        <Col xs={12} md={8} xl={4}>
          <Card variant="borderless">
            <Statistic title="Tổng nhân viên" value={stats?.total ?? 0} prefix={<TeamOutlined />} loading={!stats} />
          </Card>
        </Col>
        <Col xs={12} md={8} xl={5}>
          <Card variant="borderless">
            <Statistic
              title="Đang làm việc"
              value={stats?.active ?? 0}
              prefix={<CheckCircleOutlined />}
              styles={{ content: { color: "#52c41a" } }}
              loading={!stats}
            />
          </Card>
        </Col>
        <Col xs={12} md={8} xl={5}>
          <Card variant="borderless">
            <Statistic
              title="Nghỉ phép"
              value={stats?.onLeave ?? 0}
              prefix={<CoffeeOutlined />}
              styles={{ content: { color: "#faad14" } }}
              loading={!stats}
            />
          </Card>
        </Col>
        <Col xs={12} md={8} xl={5}>
          <Card variant="borderless">
            <Statistic
              title="Đã nghỉ việc"
              value={stats?.resigned ?? 0}
              prefix={<UserDeleteOutlined />}
              styles={{ content: { color: "#ff4d4f" } }}
              loading={!stats}
            />
          </Card>
        </Col>
        <Col xs={24} md={16} xl={5}>
          <Card variant="borderless">
            <Statistic
              title="Lương trung bình"
              value={stats?.avgSalary ?? 0}
              prefix={<DollarOutlined />}
              suffix="₫"
              formatter={(v) => money.format(Number(v))}
              loading={!stats}
            />
          </Card>
        </Col>
      </Row>

      <Card variant="borderless" styles={{ body: { padding: 16 } }}>
        <Space wrap size={12} style={{ marginBottom: 16 }}>
          <Input
            allowClear
            prefix={<SearchOutlined />}
            placeholder="Tìm theo tên, email, mã, số điện thoại..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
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
            options={(stats?.departments ?? []).map((d) => ({ value: d, label: d }))}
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
            options={(Object.keys(STATUS_META) as Status[]).map((s) => ({
              value: s,
              label: STATUS_META[s].label,
            }))}
            style={{ width: 160 }}
          />
          <Button icon={<ReloadOutlined />} onClick={hasFilter ? reset : load} loading={loading}>
            {hasFilter ? "Xóa bộ lọc" : "Tải lại"}
          </Button>
        </Space>

        {error && (
          <Typography.Paragraph type="danger" style={{ marginBottom: 12 }}>
            {error}
          </Typography.Paragraph>
        )}

        <Table<Employee>
          rowKey="id"
          columns={columns}
          dataSource={result.data}
          loading={loading}
          onChange={onTableChange}
          scroll={{ x: 1300 }}
          pagination={{
            current: page,
            pageSize: limit,
            total: result.total,
            showSizeChanger: true,
            pageSizeOptions: [5, 10, 20, 50],
            showTotal: (total, [from, to]) => `${from}–${to} / ${total} nhân viên`,
          }}
          locale={{ emptyText: "Không có nhân viên nào khớp bộ lọc" }}
        />
      </Card>
    </div>
  );
}
