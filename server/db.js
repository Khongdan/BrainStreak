const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const DATA_DIR = path.join(__dirname, "data");
const SQLITE_PATH = process.env.SQLITE_PATH || path.join(DATA_DIR, "brainstreak.sqlite");
const SECRET_FILE = path.join(DATA_DIR, ".jwt_secret");

const DEFAULT_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "admin@brainstreak.local").toLowerCase();
const DEFAULT_ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "Admin@123";
const DEFAULT_ADMIN_NAME = process.env.ADMIN_NAME || "Admin";

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function getJwtSecret() {
  const envSecret = process.env.JWT_SECRET;
  if (envSecret && envSecret !== "change_this_to_a_long_random_string_in_production") {
    return envSecret;
  }
  ensureDataDir();
  if (fs.existsSync(SECRET_FILE)) {
    const saved = fs.readFileSync(SECRET_FILE, "utf8").trim();
    if (saved) return saved;
  }
  const generated = crypto.randomBytes(32).toString("hex");
  fs.writeFileSync(SECRET_FILE, generated, "utf8");
  return generated;
}

if (!process.env.JWT_SECRET || process.env.JWT_SECRET === "change_this_to_a_long_random_string_in_production") {
  process.env.JWT_SECRET = getJwtSecret();
}

async function seedAdmin(queryFn) {
  const existing = await queryFn("SELECT id, role FROM users WHERE email = $1", [DEFAULT_ADMIN_EMAIL]);
  if (existing.rows.length > 0) {
    const adminUser = existing.rows[0];
    if (adminUser.role !== "admin") {
      await queryFn("UPDATE users SET role = $1 WHERE id = $2", ["admin", adminUser.id]);
    }
    await queryFn("INSERT INTO user_progress (user_id) VALUES ($1) ON CONFLICT DO NOTHING", [adminUser.id]);
    return;
  }
  const passwordHash = await bcrypt.hash(DEFAULT_ADMIN_PASSWORD, 10);
  const { rows } = await queryFn(
    "INSERT INTO users (name, email, password_hash, avatar_color, role) VALUES ($1,$2,$3,$4,$5) RETURNING id",
    [DEFAULT_ADMIN_NAME, DEFAULT_ADMIN_EMAIL, passwordHash, "#6366f1", "admin"]
  );
  if (rows[0]?.id) {
    await queryFn("INSERT INTO user_progress (user_id) VALUES ($1) ON CONFLICT DO NOTHING", [rows[0].id]);
  }
}

const usePostgres = Boolean(process.env.DATABASE_URL);

let dbAdapter;
let initPromise;

if (usePostgres) {
  const { Pool } = require("pg");
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: false } : false,
  });

  pool.on("error", (err) => {
    console.error("❌ Lỗi PostgreSQL không mong muốn:", err.message);
  });

  initPromise = (async () => {
    const schema = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");
    await pool.query(schema);
    await pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(20) NOT NULL DEFAULT 'user'");
    // Avoid ID collision with built-in mockData questions (1..20)
    await pool.query("SELECT setval(pg_get_serial_sequence('questions', 'id'), GREATEST((SELECT COALESCE(MAX(id), 0) FROM questions), 1000))");
    await seedAdmin((text, params) => pool.query(text, params));
  })().catch((err) => {
    console.error("❌ Không thể kết nối/khởi tạo PostgreSQL:", err.message);
    console.error("   Kiểm tra DATABASE_URL trong file server/.env");
    throw err;
  });

  dbAdapter = {
    type: "postgres",
    label: process.env.DATABASE_URL.replace(/:([^:@]+)@/, ":***@"),
    query: (text, params) => pool.query(text, params),
    connect: () => pool.connect(),
    ready: () => initPromise,
  };
} else {
  const { DatabaseSync } = require("node:sqlite");
  ensureDataDir();
  const sqlite = new DatabaseSync(SQLITE_PATH);
  sqlite.exec("PRAGMA journal_mode = WAL;");
  sqlite.exec("PRAGMA foreign_keys = ON;");

  const SQLITE_SCHEMA = `
    CREATE TABLE IF NOT EXISTS users (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      name          TEXT NOT NULL,
      email         TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      avatar_color  TEXT NOT NULL DEFAULT '#6366f1',
      role          TEXT NOT NULL DEFAULT 'user',
      created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );

    CREATE TABLE IF NOT EXISTS questions (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id        INTEGER REFERENCES users(id) ON DELETE CASCADE,
      text           TEXT NOT NULL,
      options        TEXT NOT NULL,
      correct_answer INTEGER NOT NULL,
      subject        TEXT DEFAULT 'Khác',
      difficulty     TEXT DEFAULT 'Trung bình',
      topic          TEXT DEFAULT 'Import',
      year           INTEGER,
      explanation    TEXT,
      is_custom      INTEGER DEFAULT 1,
      created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );

    CREATE TABLE IF NOT EXISTS exams (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id        INTEGER REFERENCES users(id) ON DELETE CASCADE,
      title          TEXT NOT NULL,
      subject        TEXT,
      difficulty     TEXT DEFAULT 'Trung bình',
      question_count INTEGER,
      duration       INTEGER DEFAULT 45,
      mode           TEXT DEFAULT 'practice',
      question_ids   TEXT DEFAULT '[]',
      is_custom      INTEGER DEFAULT 1,
      created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );

    CREATE TABLE IF NOT EXISTS attempts (
      id               TEXT PRIMARY KEY,
      user_id          INTEGER REFERENCES users(id) ON DELETE CASCADE,
      exam_id          INTEGER,
      exam_title       TEXT,
      subject          TEXT,
      started_at       TEXT,
      finished_at      TEXT,
      duration_seconds INTEGER,
      answers          TEXT DEFAULT '[]',
      score            REAL,
      correct          INTEGER DEFAULT 0,
      wrong            INTEGER DEFAULT 0,
      skipped          INTEGER DEFAULT 0,
      mode             TEXT,
      created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );

    CREATE TABLE IF NOT EXISTS question_stats (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id     INTEGER REFERENCES users(id) ON DELETE CASCADE,
      question_id INTEGER NOT NULL,
      attempts    INTEGER DEFAULT 0,
      correct     INTEGER DEFAULT 0,
      last_seen   TEXT,
      next_review TEXT,
      ease_factor REAL DEFAULT 2.5,
      interval    INTEGER DEFAULT 1,
      UNIQUE (user_id, question_id)
    );

    CREATE TABLE IF NOT EXISTS user_progress (
      user_id         INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      total_exp       INTEGER DEFAULT 0,
      level           INTEGER DEFAULT 1,
      streak          INTEGER DEFAULT 0,
      last_study_date TEXT,
      badges          TEXT DEFAULT '[]'
    );

    CREATE INDEX IF NOT EXISTS idx_attempts_user  ON attempts(user_id);
    CREATE INDEX IF NOT EXISTS idx_attempts_exam  ON attempts(exam_id);
    CREATE INDEX IF NOT EXISTS idx_qstats_user    ON question_stats(user_id);
    CREATE INDEX IF NOT EXISTS idx_questions_user ON questions(user_id);
    CREATE INDEX IF NOT EXISTS idx_exams_user     ON exams(user_id);
  `;

  sqlite.exec(SQLITE_SCHEMA);

  // Backfill role column for older SQLite DBs
  const userCols = sqlite.prepare("PRAGMA table_info(users)").all();
  if (!userCols.some((c) => c.name === "role")) {
    sqlite.exec("ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'user';");
  }

  // Avoid ID collision with built-in mockData questions (1..20)
  const maxQ = sqlite.prepare("SELECT COALESCE(MAX(id), 0) AS max_id FROM questions").get();
  if (Number(maxQ?.max_id ?? 0) < 1000) {
    const seqRow = sqlite.prepare("SELECT seq FROM sqlite_sequence WHERE name = 'questions'").get();
    if (seqRow) {
      if (Number(seqRow.seq) < 1000) {
        sqlite.prepare("UPDATE sqlite_sequence SET seq = 1000 WHERE name = 'questions'").run();
      }
    } else {
      sqlite.prepare("INSERT INTO sqlite_sequence (name, seq) VALUES ('questions', 1000)").run();
    }
  }

  const JSON_COLS = new Set(["options", "question_ids", "answers", "badges"]);
  const BOOL_COLS = new Set(["is_custom"]);

  function normalizeRow(row) {
    if (!row) return row;
    const out = { ...row };
    for (const col of JSON_COLS) {
      if (typeof out[col] === "string") {
        try {
          out[col] = JSON.parse(out[col]);
        } catch {
          // keep original value
        }
      }
    }
    for (const col of BOOL_COLS) {
      if (col in out && out[col] !== null) {
        out[col] = Boolean(out[col]);
      }
    }
    return out;
  }

  function convertQuery(text, params = []) {
    const bound = [];
    const sql = text.replace(/\$(\d+)/g, (_, idx) => {
      const value = params[Number(idx) - 1];
      if (typeof value === "boolean") bound.push(value ? 1 : 0);
      else if (value === undefined) bound.push(null);
      else bound.push(value);
      return "?";
    });
    return { sql, bound };
  }

  async function runQuery(text, params = []) {
    const trimmed = text.trim();
    const upper = trimmed.toUpperCase();
    if (upper === "BEGIN" || upper === "COMMIT" || upper === "ROLLBACK") {
      sqlite.exec(trimmed);
      return { rows: [], rowCount: 0 };
    }

    const { sql, bound } = convertQuery(trimmed, params);
    const stmt = sqlite.prepare(sql);
    const returnsRows = /^(SELECT|WITH)\b/i.test(trimmed) || /\bRETURNING\b/i.test(trimmed);

    if (returnsRows) {
      const rows = stmt.all(...bound).map(normalizeRow);
      return { rows, rowCount: rows.length };
    }
    const info = stmt.run(...bound);
    return { rows: [], rowCount: Number(info.changes ?? 0) };
  }

  initPromise = seedAdmin(runQuery);

  dbAdapter = {
    type: "sqlite",
    label: SQLITE_PATH,
    query: runQuery,
    connect: async () => ({
      query: runQuery,
      release: () => {},
    }),
    ready: () => initPromise,
  };
}

module.exports = dbAdapter;
