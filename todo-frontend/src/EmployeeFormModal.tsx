import { useState } from "react";
import { Alert, AutoComplete, Col, DatePicker, Form, Input, InputNumber, Modal, Row, Select } from "antd";
import { MailOutlined, PhoneOutlined, UserOutlined } from "@ant-design/icons";
import dayjs, { type Dayjs } from "dayjs";
import { ApiError } from "./api";
import { STATUS_META } from "./employeeUi";
import { useCreateEmployee, type Employee, type EmployeeStatus } from "./hooks/useEmployees";

interface FormValues {
  fullName: string;
  email: string;
  phone: string;
  department: string;
  position: string;
  salary: number;
  joinedAt: Dayjs;
  status: EmployeeStatus;
}

interface Props {
  open: boolean;
  departments: string[];
  onClose: () => void;
  onCreated: (employee: Employee) => void;
}

const FIELDS = ["fullName", "email", "phone", "department", "position", "salary", "joinedAt", "status"];

export default function EmployeeFormModal({ open, departments, onClose, onCreated }: Props) {
  const [form] = Form.useForm<FormValues>();
  const create = useCreateEmployee();
  const [formError, setFormError] = useState("");
  const pending = create.isPending;

  async function submit() {
    setFormError("");
    let values: FormValues;
    try {
      values = await form.validateFields();
    } catch {
      return; // lỗi đã hiện ngay dưới từng ô
    }

    create.mutate(
      { ...values, joinedAt: values.joinedAt.format("YYYY-MM-DD") },
      {
        onSuccess: (employee) => {
          onCreated(employee);
          onClose();
        },
        onError: (err) => {
          if (!(err instanceof ApiError)) {
            setFormError(
              err instanceof TypeError ? "Không kết nối được máy chủ." : (err as Error).message,
            );
            return;
          }
          // Lỗi theo từng trường từ server (validate) -> hiện dưới đúng ô nhập
          const fieldErrors = err.issues
            .filter((i) => FIELDS.includes(String(i.path[0])))
            .map((i) => ({ name: String(i.path[0]) as keyof FormValues, errors: [i.message] }));
          if (fieldErrors.length > 0) {
            form.setFields(fieldErrors);
          } else if (err.status === 409) {
            form.setFields([{ name: "email", errors: [err.message] }]); // email đã tồn tại
          } else {
            setFormError(err.message);
          }
        },
      },
    );
  }

  return (
    <Modal
      open={open}
      title="Thêm nhân viên mới"
      width={680}
      okText="Thêm nhân viên"
      cancelText="Hủy"
      onOk={submit}
      onCancel={onClose}
      confirmLoading={pending}
      cancelButtonProps={{ disabled: pending }}
      closable={!pending}
      keyboard={!pending}
      maskClosable={false}
      destroyOnHidden
      afterClose={() => {
        form.resetFields();
        create.reset();
        setFormError("");
      }}
    >
      <Form<FormValues>
        form={form}
        layout="vertical"
        requiredMark="optional"
        disabled={pending}
        initialValues={{ status: "active", joinedAt: dayjs() }}
        onValuesChange={() => formError && setFormError("")}
        style={{ marginTop: 16 }}
      >
        {formError && <Alert type="error" showIcon title={formError} style={{ marginBottom: 16 }} />}

        <Row gutter={16}>
          <Col xs={24} md={12}>
            <Form.Item
              label="Họ và tên"
              name="fullName"
              rules={[
                { required: true, whitespace: true, message: "Vui lòng nhập họ tên" },
                { min: 2, message: "Họ tên tối thiểu 2 ký tự" },
                { max: 100, message: "Họ tên tối đa 100 ký tự" },
              ]}
            >
              <Input prefix={<UserOutlined />} placeholder="Nguyễn Văn A" autoFocus />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item
              label="Email"
              name="email"
              validateTrigger="onBlur"
              rules={[
                { required: true, message: "Vui lòng nhập email" },
                { type: "email", message: "Email không đúng định dạng" },
              ]}
            >
              <Input prefix={<MailOutlined />} placeholder="ten@congty.vn" inputMode="email" />
            </Form.Item>
          </Col>

          <Col xs={24} md={12}>
            <Form.Item
              label="Số điện thoại"
              name="phone"
              validateTrigger="onBlur"
              rules={[
                { required: true, message: "Vui lòng nhập số điện thoại" },
                { pattern: /^(0|\+84)\d{9}$/, message: "Số điện thoại không hợp lệ (VD: 0912345678)" },
              ]}
            >
              <Input prefix={<PhoneOutlined />} placeholder="0912345678" inputMode="tel" />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item
              label="Phòng ban"
              name="department"
              extra="Chọn phòng ban có sẵn hoặc gõ tên phòng ban mới"
              rules={[
                { required: true, whitespace: true, message: "Vui lòng nhập phòng ban" },
                { max: 50, message: "Tối đa 50 ký tự" },
              ]}
            >
              <AutoComplete
                placeholder="Chọn hoặc nhập phòng ban"
                options={departments.map((d) => ({ value: d }))}
                filterOption={(input, option) =>
                  (option?.value ?? "").toLowerCase().includes(input.toLowerCase())
                }
              />
            </Form.Item>
          </Col>

          <Col xs={24} md={12}>
            <Form.Item
              label="Chức vụ"
              name="position"
              rules={[
                { required: true, whitespace: true, message: "Vui lòng nhập chức vụ" },
                { max: 100, message: "Tối đa 100 ký tự" },
              ]}
            >
              <Input placeholder="Lập trình viên" />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item
              label="Lương / tháng"
              name="salary"
              rules={[
                { required: true, message: "Vui lòng nhập mức lương" },
                { type: "number", min: 0, message: "Lương không được âm" },
              ]}
            >
              <InputNumber<number>
                style={{ width: "100%" }}
                min={0}
                max={1_000_000_000}
                step={500_000}
                precision={0}
                placeholder="15.000.000"
                suffix="₫"
                formatter={(v) => `${v ?? ""}`.replace(/\B(?=(\d{3})+(?!\d))/g, ".")}
                parser={(v) => Number((v ?? "").replace(/\./g, ""))}
              />
            </Form.Item>
          </Col>

          <Col xs={24} md={12}>
            <Form.Item
              label="Ngày vào làm"
              name="joinedAt"
              rules={[{ required: true, message: "Vui lòng chọn ngày vào làm" }]}
            >
              <DatePicker
                style={{ width: "100%" }}
                format="DD/MM/YYYY"
                allowClear={false}
                disabledDate={(d) => d.isAfter(dayjs(), "day")}
              />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item label="Trạng thái" name="status">
              <Select
                options={(Object.keys(STATUS_META) as EmployeeStatus[]).map((s) => ({
                  value: s,
                  label: STATUS_META[s].label,
                }))}
              />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  );
}
