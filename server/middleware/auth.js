const jwt = require("jsonwebtoken");
const db = require("../db");

function authMiddleware(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Không có token xác thực" });
  }
  const token = header.slice(7);
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = payload.userId;
    next();
  } catch {
    return res.status(401).json({ error: "Token không hợp lệ hoặc đã hết hạn" });
  }
}

async function requireAdmin(req, res, next) {
  try {
    const { rows } = await db.query("SELECT role FROM users WHERE id = $1", [req.userId]);
    if (rows.length === 0 || rows[0].role !== "admin") {
      return res.status(403).json({ error: "Chỉ tài khoản Admin mới có quyền truy cập" });
    }
    req.userRole = "admin";
    next();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Lỗi server" });
  }
}

authMiddleware.requireAdmin = requireAdmin;
module.exports = authMiddleware;
