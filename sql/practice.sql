-- Bài tập SQL trên database todo. Chạy trong Neon SQL Editor hoặc `npm run db:studio`.
-- Tên bảng/cột lấy từ src/db/schema.ts. Hãy tự gõ lại thay vì copy để nhớ cú pháp.

-- 1. SELECT, WHERE, ORDER BY, LIMIT
SELECT id, title, completed FROM todos WHERE completed = false ORDER BY id DESC LIMIT 5;

-- 2. JOIN: todo kèm tên danh mục (INNER JOIN bỏ todo không có danh mục)
SELECT t.id, t.title, c.name AS category
FROM todos t
JOIN categories c ON c.id = t.category_id;

-- 3. LEFT JOIN: giữ cả todo không có danh mục (đây là cách API đang dùng)
SELECT t.id, t.title, c.name AS category
FROM todos t
LEFT JOIN categories c ON c.id = t.category_id;

-- 4. GROUP BY + COUNT: số todo mỗi danh mục
SELECT c.name, COUNT(t.id) AS so_todo
FROM categories c
LEFT JOIN todos t ON t.category_id = c.id
GROUP BY c.id, c.name
ORDER BY so_todo DESC;

-- 5. HAVING: chỉ danh mục có từ 2 todo trở lên
SELECT c.name, COUNT(*) AS so_todo
FROM categories c
JOIN todos t ON t.category_id = c.id
GROUP BY c.name
HAVING COUNT(*) >= 2;

-- 6. Thống kê theo user: tổng, đã xong, tỉ lệ hoàn thành
SELECT u.email,
       COUNT(t.id) AS tong,
       COUNT(*) FILTER (WHERE t.completed) AS da_xong,
       ROUND(100.0 * COUNT(*) FILTER (WHERE t.completed) / NULLIF(COUNT(t.id), 0), 1) AS ti_le
FROM users u
LEFT JOIN todos t ON t.user_id = u.id
GROUP BY u.id, u.email;

-- 7. Subquery: user chưa có todo nào
SELECT email FROM users WHERE id NOT IN (SELECT DISTINCT user_id FROM todos);

-- 8. Transaction: cả hai lệnh cùng thành công hoặc cùng bị hủy
BEGIN;
UPDATE todos SET completed = true WHERE category_id = 1;
DELETE FROM categories WHERE id = 1;  -- todo vẫn còn, category_id về NULL (ON DELETE SET NULL)
ROLLBACK;  -- đổi thành COMMIT để lưu thật

-- 9. Index và EXPLAIN: xem Postgres chạy truy vấn thế nào
EXPLAIN ANALYZE SELECT * FROM todos WHERE user_id = 1 AND completed = false;
-- Thử tạo index rồi chạy lại EXPLAIN ANALYZE để so sánh (cần nhiều dòng dữ liệu mới thấy khác biệt):
-- CREATE INDEX todos_user_completed_idx ON todos (user_id, completed);
