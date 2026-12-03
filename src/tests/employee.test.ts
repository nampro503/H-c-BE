import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { app } from "../app";
import { db, runMigrations } from "../db";
import { employees } from "../db/schema";
import { employeeSeeds } from "../db/seed-data";

let token: string;
const auth = () => ({ Authorization: `Bearer ${token}` });
const get = (qs = "") => request(app).get(`/api/employees${qs}`).set(auth());

before(async () => {
  await runMigrations();
  await db.insert(employees).values(employeeSeeds);
  const res = await request(app)
    .post("/api/auth/register")
    .send({ email: `emp-${Date.now()}@example.com`, password: "123456" });
  token = res.body.accessToken;
});

describe("dữ liệu mẫu", () => {
  it("có đúng 30 nhân viên, mã, email, số điện thoại không trùng", () => {
    assert.equal(employeeSeeds.length, 30);
    for (const key of ["code", "email", "phone"] as const) {
      assert.equal(new Set(employeeSeeds.map((e) => e[key])).size, 30, `${key} bị trùng`);
    }
  });

  it("email chỉ gồm ký tự ASCII", () => {
    for (const e of employeeSeeds) assert.match(e.email, /^[a-z0-9.]+@congty\.vn$/);
  });
});

describe("GET /api/employees", () => {
  it("cần đăng nhập", async () => {
    const res = await request(app).get("/api/employees");
    assert.equal(res.status, 401);
  });

  it("phân trang mặc định", async () => {
    const res = await get();
    assert.equal(res.status, 200);
    assert.equal(res.body.total, 30);
    assert.equal(res.body.data.length, 10);
    assert.equal(res.body.data[0].code, "NV001");
  });

  it("trang cuối", async () => {
    const res = await get("?page=3&limit=12");
    assert.equal(res.body.data.length, 6);
  });

  it("tìm theo tên có dấu, không phân biệt hoa thường", async () => {
    const res = await get("?search=nguyễn");
    assert.ok(res.body.total >= 2);
    for (const e of res.body.data) assert.match(e.fullName.toLowerCase(), /nguyễn/);
  });

  it("tìm theo mã nhân viên", async () => {
    const res = await get("?search=NV007");
    assert.equal(res.body.total, 1);
    assert.equal(res.body.data[0].code, "NV007");
  });

  it("lọc theo phòng ban và trạng thái", async () => {
    const dept = await get(`?department=${encodeURIComponent("Kỹ thuật")}&limit=100`);
    assert.ok(dept.body.total > 0);
    for (const e of dept.body.data) assert.equal(e.department, "Kỹ thuật");

    const status = await get("?status=resigned&limit=100");
    assert.equal(status.body.total, employeeSeeds.filter((e) => e.status === "resigned").length);
  });

  it("sắp xếp theo lương giảm dần", async () => {
    const res = await get("?sortBy=salary&sortOrder=desc&limit=100");
    const salaries: number[] = res.body.data.map((e: { salary: number }) => e.salary);
    assert.deepEqual(salaries, [...salaries].sort((a, b) => b - a));
  });

  it("từ chối cột sắp xếp lạ (chống SQL injection qua tên cột)", async () => {
    const res = await get("?sortBy=password_hash");
    assert.equal(res.status, 400);
  });

  it("từ chối trạng thái không hợp lệ", async () => {
    const res = await get("?status=abc");
    assert.equal(res.status, 400);
  });
});

describe("GET /api/employees/stats", () => {
  it("thống kê khớp dữ liệu", async () => {
    const res = await request(app).get("/api/employees/stats").set(auth());
    assert.equal(res.body.total, 30);
    assert.equal(res.body.active + res.body.onLeave + res.body.resigned, 30);
    assert.equal(res.body.departments.length, 6);
    const avg = employeeSeeds.reduce((s, e) => s + e.salary, 0) / 30;
    assert.equal(res.body.avgSalary, Math.round(avg));
  });
});
