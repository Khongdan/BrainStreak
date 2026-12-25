const path = require("path");
const fs = require("fs");
require("dotenv").config({ path: path.join(__dirname, ".env") });
const express = require("express");
const cors = require("cors");
const db = require("./db");

const app = express();

// Cho phép tất cả localhost port trong dev, production dùng FRONTEND_URL hoặc same-origin
const allowedOrigins = process.env.FRONTEND_URL
  ? [process.env.FRONTEND_URL]
  : [/^http:\/\/localhost:\d+$/, /^http:\/\/127\.0\.0\.1:\d+$/];

app.use(cors({
  origin: allowedOrigins,
  credentials: true,
}));
app.use(express.json());

// Routes
app.use("/api/auth",      require("./routes/auth"));
app.use("/api/questions", require("./routes/questions"));
app.use("/api/exams",     require("./routes/exams"));
app.use("/api/attempts",  require("./routes/attempts"));
app.use("/api/progress",  require("./routes/progress"));
app.use("/api/admin",     require("./routes/admin"));

// Health check
app.get("/api/health", async (req, res) => {
  try {
    await db.query("SELECT 1");
    res.json({ status: "ok", db: "connected", engine: db.type });
  } catch (err) {
    res.status(500).json({ status: "error", db: "disconnected", engine: db.type, detail: err.message });
  }
});

// Serve frontend build (dist/) if available
const distDir = path.join(__dirname, "..", "dist");
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api/")) return next();
    res.sendFile(path.join(distDir, "index.html"));
  });
}

const PORT = process.env.PORT || 3001;

db.ready()
  .catch(() => {
    // Error already logged in db.js; keep server up so /api/health reports status
  })
  .finally(() => {
    app.listen(PORT, () => {
      const uiStatus = fs.existsSync(distDir) ? "" : " | chưa build dist/";
      console.log(`✅ BrainStreak: http://localhost:${PORT} (DB: ${db.type}${uiStatus})`);
    });
  });
