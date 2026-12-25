const router = require("express").Router();
const db = require("../db");
const auth = require("../middleware/auth");

function validateQuestion(raw, defaults = {}) {
  const text = typeof raw?.text === "string" ? raw.text.trim() : "";
  if (!text) return { error: "Thiếu nội dung câu hỏi" };

  const rawOptions = Array.isArray(raw?.options) ? raw.options : [];
  const options = rawOptions.map((o) => String(o ?? "").trim()).filter(Boolean);
  if (options.length < 2) return { error: "Cần ít nhất 2 đáp án" };

  const correctAnswer = Number(raw?.correctAnswer);
  if (!Number.isInteger(correctAnswer) || correctAnswer < 0 || correctAnswer >= options.length) {
    return { error: `correctAnswer phải từ 0 đến ${options.length - 1}` };
  }

  return {
    data: {
      text,
      options,
      correctAnswer,
      subject: String(raw?.subject || defaults.subject || "Khác").trim() || "Khác",
      difficulty: String(raw?.difficulty || defaults.difficulty || "Trung bình").trim() || "Trung bình",
      topic: String(raw?.topic || defaults.topic || "Chung").trim() || "Chung",
      year: Number(raw?.year || defaults.year) || new Date().getFullYear(),
      explanation: typeof raw?.explanation === "string" ? raw.explanation.trim() : "",
    },
  };
}

function toQuestion(row) {
  return {
    id: row.id,
    text: row.text,
    options: row.options,
    correctAnswer: row.correct_answer,
    subject: row.subject,
    difficulty: row.difficulty,
    topic: row.topic,
    year: row.year,
    explanation: row.explanation,
    isCustom: row.is_custom,
    createdAt: row.created_at,
  };
}

// GET /api/questions – lấy câu hỏi custom của user
router.get("/", auth, async (req, res) => {
  try {
    const { rows } = await db.query(
      "SELECT * FROM questions WHERE user_id = $1 ORDER BY created_at DESC",
      [req.userId]
    );
    res.json(rows.map(toQuestion));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Lỗi server" });
  }
});

// GET /api/questions/export – xuất câu hỏi ra JSON theo môn / chủ đề
router.get("/export", auth, async (req, res) => {
  try {
    const { subject, topic } = req.query;
    const conds = ["user_id = $1"];
    const params = [req.userId];
    if (subject && subject !== "all") {
      params.push(String(subject));
      conds.push(`subject = $${params.length}`);
    }
    if (topic && topic !== "all") {
      params.push(String(topic));
      conds.push(`topic = $${params.length}`);
    }
    const { rows } = await db.query(
      `SELECT * FROM questions WHERE ${conds.join(" AND ")} ORDER BY subject, topic, id`,
      params
    );
    const payload = {
      exportedAt: new Date().toISOString(),
      count: rows.length,
      ...(subject && subject !== "all" ? { subject: String(subject) } : {}),
      ...(topic && topic !== "all" ? { topic: String(topic) } : {}),
      questions: rows.map((r) => ({
        text: r.text,
        options: r.options,
        correctAnswer: r.correct_answer,
        subject: r.subject,
        difficulty: r.difficulty,
        topic: r.topic,
        year: r.year,
        explanation: r.explanation,
      })),
    };
    res.json(payload);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Lỗi server" });
  }
});

// POST /api/questions/bulk – import nhiều câu hỏi JSON trong 1 transaction
router.post("/bulk", auth, async (req, res) => {
  const body = req.body;
  const list = Array.isArray(body) ? body : body?.questions;
  if (!Array.isArray(list) || list.length === 0) {
    return res.status(400).json({ error: "File JSON không có danh sách câu hỏi hợp lệ" });
  }
  if (list.length > 1000) {
    return res.status(400).json({ error: "Tối đa 1000 câu hỏi mỗi lần import" });
  }

  const defaults = Array.isArray(body)
    ? {}
    : {
        subject: body.subject,
        topic: body.topic,
        difficulty: body.difficulty,
        year: body.year,
      };

  const valid = [];
  const errors = [];
  list.forEach((item, idx) => {
    const check = validateQuestion(item, defaults);
    if (check.error) errors.push({ index: idx + 1, error: check.error });
    else valid.push(check.data);
  });

  if (valid.length === 0) {
    return res.status(400).json({ error: "Không có câu hỏi hợp lệ để import", errors });
  }

  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const saved = [];
    for (const q of valid) {
      const { rows } = await client.query(
        `INSERT INTO questions (user_id, text, options, correct_answer, subject, difficulty, topic, year, explanation, is_custom)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
         RETURNING *`,
        [
          req.userId,
          q.text,
          JSON.stringify(q.options),
          q.correctAnswer,
          q.subject,
          q.difficulty,
          q.topic,
          q.year,
          q.explanation,
          true,
        ]
      );
      saved.push(toQuestion(rows[0]));
    }
    await client.query("COMMIT");
    res.json({ added: saved.length, failed: errors.length, errors, questions: saved });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error(err);
    res.status(500).json({ error: "Lỗi server khi import câu hỏi" });
  } finally {
    client.release();
  }
});

// POST /api/questions – lưu câu hỏi mới
router.post("/", auth, async (req, res) => {
  const check = validateQuestion(req.body);
  if (check.error) return res.status(400).json({ error: check.error });
  const q = check.data;
  try {
    const { rows } = await db.query(
      `INSERT INTO questions (user_id, text, options, correct_answer, subject, difficulty, topic, year, explanation, is_custom)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       RETURNING *`,
      [
        req.userId,
        q.text,
        JSON.stringify(q.options),
        q.correctAnswer,
        q.subject,
        q.difficulty,
        q.topic,
        q.year,
        q.explanation,
        true,
      ]
    );
    res.json(toQuestion(rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Lỗi server" });
  }
});

// PUT /api/questions/:id – sửa câu hỏi
router.put("/:id", auth, async (req, res) => {
  const check = validateQuestion(req.body);
  if (check.error) return res.status(400).json({ error: check.error });
  const q = check.data;
  try {
    const { rows } = await db.query(
      `UPDATE questions
       SET text=$1, options=$2, correct_answer=$3, subject=$4, difficulty=$5, topic=$6, year=$7, explanation=$8
       WHERE id=$9 AND user_id=$10
       RETURNING *`,
      [
        q.text,
        JSON.stringify(q.options),
        q.correctAnswer,
        q.subject,
        q.difficulty,
        q.topic,
        q.year,
        q.explanation,
        req.params.id,
        req.userId,
      ]
    );
    if (rows.length === 0) return res.status(404).json({ error: "Không tìm thấy câu hỏi" });
    res.json(toQuestion(rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Lỗi server" });
  }
});

// DELETE /api/questions/topic – xóa cả một chủ đề / bộ câu hỏi
router.delete("/topic", auth, async (req, res) => {
  const subject = String(req.query.subject ?? req.body?.subject ?? "").trim();
  const topic = String(req.query.topic ?? req.body?.topic ?? "").trim();
  if (!topic) return res.status(400).json({ error: "Thiếu tên chủ đề (topic)" });
  try {
    const result = subject
      ? await db.query(
          "DELETE FROM questions WHERE user_id = $1 AND subject = $2 AND topic = $3",
          [req.userId, subject, topic]
        )
      : await db.query(
          "DELETE FROM questions WHERE user_id = $1 AND topic = $2",
          [req.userId, topic]
        );
    res.json({ ok: true, deleted: result.rowCount ?? 0 });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Lỗi server" });
  }
});

// DELETE /api/questions/:id
router.delete("/:id", auth, async (req, res) => {
  try {
    await db.query("DELETE FROM questions WHERE id = $1 AND user_id = $2", [req.params.id, req.userId]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Lỗi server" });
  }
});

module.exports = router;
