const router = require("express").Router();
const db = require("../db");
const auth = require("../middleware/auth");

// GET /api/admin/overview – thống kê tổng quan & danh sách user
router.get("/overview", auth, auth.requireAdmin, async (req, res) => {
  try {
    const [uCount, qCount, eCount, aCount, usersRes] = await Promise.all([
      db.query("SELECT COUNT(*) AS count FROM users"),
      db.query("SELECT COUNT(*) AS count FROM questions"),
      db.query("SELECT COUNT(*) AS count FROM exams"),
      db.query("SELECT COUNT(*) AS count FROM attempts"),
      db.query(`
        SELECT u.id, u.name, u.email, u.avatar_color, u.role, u.created_at,
               COALESCE(p.level, 1) AS level,
               COALESCE(p.streak, 0) AS streak,
               COALESCE(p.total_exp, 0) AS total_exp,
               (SELECT COUNT(*) FROM attempts a WHERE a.user_id = u.id) AS attempt_count,
               (SELECT COUNT(*) FROM questions q WHERE q.user_id = u.id) AS question_count
        FROM users u
        LEFT JOIN user_progress p ON p.user_id = u.id
        ORDER BY u.id ASC
      `),
    ]);

    res.json({
      stats: {
        users: Number(uCount.rows[0].count),
        questions: Number(qCount.rows[0].count),
        exams: Number(eCount.rows[0].count),
        attempts: Number(aCount.rows[0].count),
      },
      users: usersRes.rows.map((r) => ({
        id: r.id,
        name: r.name,
        email: r.email,
        avatarColor: r.avatar_color,
        role: r.role || "user",
        createdAt: r.created_at,
        level: Number(r.level),
        streak: Number(r.streak),
        totalExp: Number(r.total_exp),
        attemptCount: Number(r.attempt_count),
        questionCount: Number(r.question_count),
      })),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Lỗi server" });
  }
});

// DELETE /api/admin/users/:id – xóa user thường (không xóa chính mình hoặc admin khác)
router.delete("/users/:id", auth, auth.requireAdmin, async (req, res) => {
  const targetId = Number(req.params.id);
  if (targetId === Number(req.userId)) {
    return res.status(400).json({ error: "Không thể tự xóa tài khoản đang đăng nhập" });
  }
  try {
    const { rows } = await db.query("SELECT id, role FROM users WHERE id = $1", [targetId]);
    if (rows.length === 0) return res.status(404).json({ error: "Không tìm thấy người dùng" });
    if (rows[0].role === "admin") {
      return res.status(400).json({ error: "Không thể xóa tài khoản Admin" });
    }
    await db.query("DELETE FROM users WHERE id = $1", [targetId]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Lỗi server" });
  }
});

module.exports = router;
