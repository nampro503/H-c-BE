import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { app } from "../app";
import { runMigrations } from "../db";

let token: string;
const auth = () => ({ Authorization: `Bearer ${token}` });

before(async () => {
  await runMigrations();
  const res = await request(app)
    .post("/api/auth/register")
    .send({ email: `test-${Date.now()}@example.com`, password: "123456" });
  token = res.body.accessToken;
});

describe("auth", () => {
  it("chặn khi không có token", async () => {
    const res = await request(app).get("/api/todos");
    assert.equal(res.status, 401);
  });

  it("từ chối email sai định dạng", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ email: "x", password: "123456" });
    assert.equal(res.status, 400);
  });

  it("đăng nhập sai mật khẩu", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "khong-ton-tai@example.com", password: "123456" });
    assert.equal(res.status, 401);
  });
});

describe("todos", () => {
  it("tạo, lấy chi tiết, cập nhật, xóa", async () => {
    const created = await request(app).post("/api/todos").set(auth()).send({ title: "Học test" });
    assert.equal(created.status, 201);
    const id = created.body.id;

    const detail = await request(app).get(`/api/todos/${id}`).set(auth());
    assert.equal(detail.body.title, "Học test");

    const updated = await request(app)
      .put(`/api/todos/${id}`)
      .set(auth())
      .send({ title: "Đã đổi", completed: true });
    assert.equal(updated.body.title, "Đã đổi");
    assert.equal(updated.body.completed, true);

    const del = await request(app).delete(`/api/todos/${id}`).set(auth());
    assert.equal(del.status, 200);

    const gone = await request(app).get(`/api/todos/${id}`).set(auth());
    assert.equal(gone.status, 404);
  });

  it("validate title rỗng", async () => {
    const res = await request(app).post("/api/todos").set(auth()).send({ title: "  " });
    assert.equal(res.status, 400);
  });

  it("phân trang và lọc", async () => {
    for (let i = 0; i < 3; i++) {
      await request(app).post("/api/todos").set(auth()).send({ title: `t${i}` });
    }
    const res = await request(app).get("/api/todos?page=1&limit=2&completed=false").set(auth());
    assert.equal(res.body.data.length, 2);
    assert.ok(res.body.total >= 3);
  });

  it("user khác không thấy todo của mình", async () => {
    const other = await request(app)
      .post("/api/auth/register")
      .send({ email: `other-${Date.now()}@example.com`, password: "123456" });
    const created = await request(app).post("/api/todos").set(auth()).send({ title: "riêng tư" });
    const res = await request(app)
      .get(`/api/todos/${created.body.id}`)
      .set({ Authorization: `Bearer ${other.body.accessToken}` });
    assert.equal(res.status, 404);
  });
});

describe("health, refresh", () => {
  it("GET /health", async () => {
    const res = await request(app).get("/health");
    assert.equal(res.status, 200);
    assert.equal(res.body.status, "ok");
  });

  it("refresh xoay vòng token và logout thu hồi token", async () => {
    const reg = await request(app)
      .post("/api/auth/register")
      .send({ email: `r-${Date.now()}@example.com`, password: "123456" });
    const first = reg.body.refreshToken;

    const r1 = await request(app).post("/api/auth/refresh").send({ refreshToken: first });
    assert.equal(r1.status, 200);
    assert.ok(r1.body.accessToken);

    // Token cũ đã bị xoay vòng, dùng lại phải bị từ chối
    const reuse = await request(app).post("/api/auth/refresh").send({ refreshToken: first });
    assert.equal(reuse.status, 401);

    await request(app).post("/api/auth/logout").send({ refreshToken: r1.body.refreshToken });
    const afterLogout = await request(app)
      .post("/api/auth/refresh")
      .send({ refreshToken: r1.body.refreshToken });
    assert.equal(afterLogout.status, 401);
  });

  it("JSON sai cú pháp trả 400", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .set("Content-Type", "application/json")
      .send("{bad");
    assert.equal(res.status, 400);
  });
});
