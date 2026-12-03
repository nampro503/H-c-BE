import type { EmployeeStatus } from "./schema";

export interface EmployeeSeed {
  code: string;
  fullName: string;
  email: string;
  phone: string;
  department: string;
  position: string;
  salary: number;
  status: EmployeeStatus;
  joinedAt: string;
}

const DEPARTMENTS: Record<string, string[]> = {
  "Kỹ thuật": ["Lập trình viên", "Kỹ sư phần mềm", "Kiểm thử viên", "Trưởng nhóm kỹ thuật"],
  "Kinh doanh": ["Nhân viên kinh doanh", "Chuyên viên tư vấn", "Trưởng phòng kinh doanh"],
  "Nhân sự": ["Chuyên viên nhân sự", "Chuyên viên tuyển dụng"],
  "Kế toán": ["Kế toán viên", "Kế toán trưởng"],
  Marketing: ["Chuyên viên marketing", "Content creator", "Thiết kế đồ họa"],
  "Vận hành": ["Nhân viên vận hành", "Chuyên viên hành chính"],
};

// Họ tên đủ 30 người, cố định để mỗi lần seed ra cùng một dữ liệu
const NAMES = [
  "Nguyễn Văn An", "Trần Thị Bình", "Lê Hoàng Cường", "Phạm Minh Dũng", "Hoàng Thị Em",
  "Vũ Quang Huy", "Đặng Thu Hà", "Bùi Anh Khoa", "Đỗ Thị Lan", "Ngô Gia Bảo",
  "Dương Thanh Tùng", "Lý Thị Mai", "Phan Đức Nam", "Võ Ngọc Oanh", "Trương Quốc Phong",
  "Đinh Thị Quyên", "Hồ Văn Sơn", "Mai Thùy Trang", "Lương Hải Đăng", "Tạ Thị Uyên",
  "Cao Minh Vương", "Châu Bảo Yến", "Nguyễn Thành Đạt", "Trần Khánh Linh", "Lê Thị Hạnh",
  "Phạm Đình Khôi", "Hoàng Gia Hưng", "Vũ Thị Ngân", "Đặng Hữu Phước", "Bùi Thị Thảo",
];

// Bỏ dấu tiếng Việt để tạo email
const toAscii = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D");

const deptNames = Object.keys(DEPARTMENTS);

export const employeeSeeds: EmployeeSeed[] = NAMES.map((fullName, i) => {
  const department = deptNames[i % deptNames.length];
  const positions = DEPARTMENTS[department];
  const parts = toAscii(fullName).toLowerCase().split(" ");
  // Email dạng ten.ho + số thứ tự để không bao giờ trùng
  const email = `${parts[parts.length - 1]}.${parts[0]}${i + 1}@congty.vn`;

  // 21 đang làm, 5 nghỉ phép, 4 đã nghỉ việc
  const status: EmployeeStatus = i % 6 === 5 ? "on_leave" : i % 7 === 6 ? "resigned" : "active";

  const year = 2019 + (i % 8);
  const month = String(((i * 5) % 12) + 1).padStart(2, "0");
  const day = String(((i * 7) % 28) + 1).padStart(2, "0");

  return {
    code: `NV${String(i + 1).padStart(3, "0")}`,
    fullName,
    email,
    phone: `09${String(10000000 + i * 3719317).slice(0, 8)}`,
    department,
    position: positions[i % positions.length],
    salary: (12 + ((i * 7) % 40)) * 1_000_000,
    status,
    joinedAt: `${year}-${month}-${day}`,
  };
});
