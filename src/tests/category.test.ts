import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { app } from "../app";
import { runMigrations } from "../db";

let token: string;
let otherToken: string;
const auth = (t = token) => ({ Authorization: `Bearer ${t}` });

async function register(prefix: string) {
  const res = await request(app)
    .post("/api/auth/register")
    .send({ email: `${prefix}-${Date.now()}@example.com`, password: "123456" });
  return res.body.accessToken as string;
}

before(async () => {
  await runMigrations();
  token = await register("cat");
  otherToken = await register("cat-other");
});

describe("categories", () => {
  it("tạo, liệt kê, chặn trùng tên", async () => {
    const created = await request(app).post("/api/categories").set(auth()).send({ name: "Học tập" });
    assert.equal(created.status, 201);

    const dup = await request(app).post("/api/categories").set(auth()).send({ name: "Học tập" });
    assert.equal(dup.status, 409);

    // Người khác dùng cùng tên vẫn được
    const other = await request(app).post("/api/categories").set(auth(otherToken)).send({ name: "Học tập" });
    assert.equal(other.status, 201);

    const list = await request(app).get("/api/categories").set(auth());
    assert.equal(list.body.length, 1);
  });

  it("gắn danh mục vào todo, lọc theo danh mục, trả về categoryName", async () => {
    const cat = await request(app).post("/api/categories").set(auth()).send({ name: "Công việc" });
    const todo = await request(app)
      .post("/api/todos")
      .set(auth())
      .send({ title: "Viết báo cáo", categoryId: cat.body.id });
    assert.equal(todo.status, 201);
    assert.equal(todo.body.categoryName, "Công việc");

    await request(app).post("/api/todos").set(auth()).send({ title: "Không danh mục" });

    const filtered = await request(app).get(`/api/todos?categoryId=${cat.body.id}`).set(auth());
    assert.equal(filtered.body.total, 1);
    assert.equal(filtered.body.data[0].title, "Viết báo cáo");
  });

  it("không gắn được danh mục của người khác", async () => {
    const otherCat = await request(app).post("/api/categories").set(auth(otherToken)).send({ name: "Riêng" });
    const res = await request(app)
      .post("/api/todos")
      .set(auth())
      .send({ title: "x", categoryId: otherCat.body.id });
    assert.equal(res.status, 400);
  });

  it("xóa danh mục thì todo còn lại và categoryId về null", async () => {
    const cat = await request(app).post("/api/categories").set(auth()).send({ name: "Tạm" });
    const todo = await request(app)
      .post("/api/todos")
      .set(auth())
      .send({ title: "Gắn tạm", categoryId: cat.body.id });

    const del = await request(app).delete(`/api/categories/${cat.body.id}`).set(auth());
    assert.equal(del.status, 200);

    const after = await request(app).get(`/api/todos/${todo.body.id}`).set(auth());
    assert.equal(after.status, 200);
    assert.equal(after.body.categoryId, null);
  });

  it("PUT với categoryId null bỏ danh mục", async () => {
    const cat = await request(app).post("/api/categories").set(auth()).send({ name: "Bỏ" });
    const todo = await request(app).post("/api/todos").set(auth()).send({ title: "t", categoryId: cat.body.id });
    const res = await request(app).put(`/api/todos/${todo.body.id}`).set(auth()).send({ categoryId: null });
    assert.equal(res.body.categoryId, null);
    assert.equal(res.body.completed, false); // không bị đảo trạng thái
  });
});

describe("tìm kiếm và phân trang", () => {
  let t: string;
  before(async () => {
    t = await register("search");
    for (const title of ["Học Express", "học react", "Mua sữa 100%", "Đi chợ_sáng", "Đi chợ"]) {
      await request(app).post("/api/todos").set(auth(t)).send({ title });
    }
  });

  it("tìm không phân biệt hoa thường", async () => {
    const res = await request(app).get("/api/todos?search=HỌC").set(auth(t));
    assert.equal(res.body.total, 2);
  });

  it("% và _ được coi là ký tự thường", async () => {
    const pct = await request(app).get("/api/todos?search=%25").set(auth(t));
    assert.equal(pct.body.total, 1);
    assert.equal(pct.body.data[0].title, "Mua sữa 100%");

    const us = await request(app).get("/api/todos?search=_").set(auth(t));
    assert.equal(us.body.total, 1);
    assert.equal(us.body.data[0].title, "Đi chợ_sáng");
  });

  it("total phản ánh kết quả tìm kiếm, không phải toàn bộ danh sách", async () => {
    const res = await request(app).get("/api/todos?search=chợ&limit=1&page=2").set(auth(t));
    assert.equal(res.body.total, 2);
    assert.equal(res.body.data.length, 1);
    assert.equal(res.body.page, 2);
  });

  it("trang vượt quá tổng trả danh sách rỗng", async () => {
    const res = await request(app).get("/api/todos?page=99").set(auth(t));
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.data, []);
    assert.equal(res.body.total, 5);
  });

  it("limit quá lớn bị từ chối", async () => {
    const res = await request(app).get("/api/todos?limit=1000").set(auth(t));
    assert.equal(res.status, 400);
  });

  it("tìm kiếm chỉ trong todo của chính mình", async () => {
    const other = await register("search-other");
    const res = await request(app).get("/api/todos?search=học").set(auth(other));
    assert.equal(res.body.total, 0);
  });
});
