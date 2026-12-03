import { useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router";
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
import { useDebounce } from "../../../hooks/useDebounce";
import EmployeeFormModal from "../components/EmployeeFormModal";
import { EmployeeAvatar } from "../components/EmployeeAvatar";
import { DEFAULT_EMPLOYEE_PARAMS, EMPLOYEE_STATUS_KEYS, EMPLOYEES_PATH, PAGE_SIZE_OPTIONS, STATUS_META } from "../constants";
import { useEmployeeFilters } from "../hooks/useEmployeeFilters";
import { useEmployeeList, useEmployeeStats, usePrefetchEmployee } from "../hooks/useEmployees";
import type { Employee, EmployeeSortKey, EmployeesOutletContext, EmployeeStatus } from "../types";
import { departmentColor, formatMoney, formatNumber } from "../utils";

export default function EmployeesPage() {
  const { message } = AntdApp.useApp();

  const navigate = useNavigate();
  const { search: urlSearch } = useLocation();
  const { filters: params, update, replaceAll } = useEmployeeFilters();
  const { search, department, status, sortBy, sortOrder, page, limit } = params;

  // Ô tìm kiếm giữ giá trị gõ dở; sau 300ms mới ghi lên URL (và từ đó mới gọi API)
  const [searchInput, setSearchInput] = useState(search);
  const debounced = useDebounce(searchInput.trim(), 300);
  useEffect(() => {
    if (debounced !== search) update({ search: debounced });
    // chỉ chạy khi giá trị debounce đổi
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  const [formOpen, setFormOpen] = useState(false);
  const openDetail = (e: Employee) => navigate(`${EMPLOYEES_PATH}/${e.id}${urlSearch}`);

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
        <Button type="link" icon={<EyeOutlined />} onClick={() => openDetail(e)}>
          Xem
        </Button>
      ),
    },
  ];

  const onTableChange: TableProps<Employee>["onChange"] = (pagination, _filters, sorter) => {
    const s = Array.isArray(sorter) ? sorter[0] : sorter;
    const sortPatch =
      s?.order && s.columnKey
        ? {
            sortBy: s.columnKey as EmployeeSortKey,
            sortOrder: s.order === "ascend" ? ("asc" as const) : ("desc" as const),
          }
        : // Bấm lần thứ ba để bỏ sắp xếp: quay về mặc định
          { sortBy: DEFAULT_EMPLOYEE_PARAMS.sortBy, sortOrder: DEFAULT_EMPLOYEE_PARAMS.sortOrder };
    const pageSize = pagination.pageSize ?? DEFAULT_EMPLOYEE_PARAMS.limit;
    const sizeChanged = pageSize !== limit;
    update({ ...sortPatch, limit: pageSize, page: sizeChanged ? 1 : (pagination.current ?? 1) });
  };

  const hasFilter = Boolean(searchInput || department || status);
  const resetFilters = () => {
    setSearchInput("");
    update({ search: "", department: undefined, status: undefined });
  };

  function onCreated(e: Employee) {
    // Xóa bộ lọc và sắp xếp theo mã giảm dần để thấy ngay nhân viên vừa thêm ở đầu danh sách
    setSearchInput("");
    replaceAll({ ...DEFAULT_EMPLOYEE_PARAMS, sortOrder: "desc" });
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
              }}
              style={{ width: 320 }}
            />
            <Select
              allowClear
              placeholder="Phòng ban"
              value={department}
              onChange={(v) => {
                update({ department: v });
              }}
              options={(s?.departments ?? []).map((d) => ({ value: d, label: d }))}
              style={{ width: 160 }}
            />
            <Select
              allowClear
              placeholder="Trạng thái"
              value={status}
              onChange={(v) => {
                update({ status: v as EmployeeStatus | undefined });
              }}
              options={EMPLOYEE_STATUS_KEYS.map((k) => ({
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
            onClick: () => openDetail(e),
            // Rê chuột vào dòng là tải trước chi tiết, bấm vào sẽ hiện gần như tức thì
            onMouseEnter: () => prefetch(e.id),
            style: { cursor: "pointer" },
          })}
          pagination={{
            current: page,
            pageSize: limit,
            total: list.data?.total ?? 0,
            showSizeChanger: true,
            pageSizeOptions: PAGE_SIZE_OPTIONS,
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
      {/* Route con /employees/:id hiển thị ngăn chi tiết ở đây */}
      <Outlet context={{ rows: list.data?.data ?? [] } satisfies EmployeesOutletContext} />
    </div>
  );
}
