// ============================================================
// BrainStreak – API Client (thay thế localStorage store)
// ============================================================

const BASE = import.meta.env.VITE_API_URL ?? "";

// ---------- Token helpers ----------

export function getToken(): string | null {
  return localStorage.getItem("eq_token");
}
export function setToken(t: string) {
  localStorage.setItem("eq_token", t);
}
export function removeToken() {
  localStorage.removeItem("eq_token");
}

function headers(): HeadersInit {
  const t = getToken();
  return {
    "Content-Type": "application/json",
    ...(t ? { Authorization: `Bearer ${t}` } : {}),
  };
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: headers(),
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({ error: "Không thể kết nối đến server" }));
  if (res.status === 401) {
    // Token hết hạn → xóa và reload về trang đăng nhập
    removeToken();
    localStorage.removeItem("eq_user");
    window.location.href = "/dang-nhap";
    throw new Error("Phiên đăng nhập hết hạn");
  }
  if (!res.ok) throw new Error(data.error ?? "Lỗi server");
  return data as T;
}

// ---------- Types (giữ nguyên tương thích với store cũ) ----------

export interface AuthUser {
  name: string;
  email: string;
  avatarColor: string;
  role?: "user" | "admin";
}

export interface ExamAttempt {
  id: string;
  examId: number;
  examTitle: string;
  subject: string;
  startedAt: string;
  finishedAt: string;
  durationSeconds: number;
  answers: { questionId: number; selected: number | null }[];
  score: number;
  correct: number;
  wrong: number;
  skipped: number;
  mode: "practice" | "simulation";
}

export interface QuestionStat {
  questionId: number;
  attempts: number;
  correct: number;
  lastSeen: string;
  nextReview: string;
  easeFactor: number;
  interval: number;
}

export interface UserProgress {
  totalExp: number;
  level: number;
  streak: number;
  lastStudyDate: string;
  badges: string[];
}

export interface StoredExam {
  id: number;
  title: string;
  subject: string;
  difficulty: string;
  questionCount: number;
  duration: number;
  mode: "practice" | "simulation";
  questionIds: number[];
  isCustom: boolean;
  attempted: boolean;
  year: number;
  createdAt?: string;
}

export interface StoredQuestion {
  id: number;
  text: string;
  options: string[];
  correctAnswer: number;
  subject: string;
  difficulty: string;
  topic: string;
  year: number;
  explanation: string;
  isCustom?: boolean;
  createdAt?: string;
}

// ---------- Auth ----------

export async function apiRegister(name: string, email: string, password: string) {
  const data = await request<{ token: string; user: AuthUser }>("POST", "/api/auth/register", { name, email, password });
  setToken(data.token);
  return data.user;
}

export async function apiLogin(email: string, password: string) {
  const data = await request<{ token: string; user: AuthUser }>("POST", "/api/auth/login", { email, password });
  setToken(data.token);
  return data.user;
}

export function apiLogout() {
  removeToken();
}

// ---------- Questions ----------

export async function apiGetQuestions(): Promise<StoredQuestion[]> {
  return request("GET", "/api/questions");
}

export async function apiSaveQuestion(q: Omit<StoredQuestion, "id" | "createdAt">): Promise<StoredQuestion> {
  return request("POST", "/api/questions", q);
}

export async function apiUpdateQuestion(id: number, q: Omit<StoredQuestion, "id" | "createdAt">): Promise<StoredQuestion> {
  return request("PUT", `/api/questions/${id}`, q);
}

export interface BulkImportPayload {
  subject?: string;
  topic?: string;
  difficulty?: string;
  year?: number;
  questions: Array<Partial<Omit<StoredQuestion, "id" | "createdAt">>>;
}

export interface BulkImportResult {
  added: number;
  failed: number;
  errors: { index: number; error: string }[];
  questions: StoredQuestion[];
}

export async function apiBulkSaveQuestions(payload: BulkImportPayload): Promise<BulkImportResult> {
  return request("POST", "/api/questions/bulk", payload);
}

export async function apiExportQuestions(subject?: string, topic?: string) {
  const params = new URLSearchParams();
  if (subject && subject !== "all") params.set("subject", subject);
  if (topic && topic !== "all") params.set("topic", topic);
  const qs = params.toString();
  return request<{
    exportedAt: string;
    count: number;
    subject?: string;
    topic?: string;
    questions: Omit<StoredQuestion, "id" | "isCustom" | "createdAt">[];
  }>("GET", `/api/questions/export${qs ? `?${qs}` : ""}`);
}

export async function apiDeleteQuestion(id: number): Promise<void> {
  return request("DELETE", `/api/questions/${id}`);
}

export async function apiDeleteQuestionTopic(subject: string, topic: string): Promise<{ ok: boolean; deleted: number }> {
  const params = new URLSearchParams({ subject, topic });
  return request("DELETE", `/api/questions/topic?${params.toString()}`);
}

// ---------- Admin ----------

export interface AdminUserRow {
  id: number;
  name: string;
  email: string;
  avatarColor: string;
  role: "user" | "admin";
  createdAt: string;
  level: number;
  streak: number;
  totalExp: number;
  attemptCount: number;
  questionCount: number;
}

export interface AdminOverview {
  stats: {
    users: number;
    questions: number;
    exams: number;
    attempts: number;
  };
  users: AdminUserRow[];
}

export async function apiGetAdminOverview(): Promise<AdminOverview> {
  return request("GET", "/api/admin/overview");
}

export async function apiDeleteAdminUser(id: number): Promise<void> {
  return request("DELETE", `/api/admin/users/${id}`);
}

// ---------- Exams ----------

export async function apiGetExams(): Promise<StoredExam[]> {
  return request("GET", "/api/exams");
}

export async function apiSaveExam(exam: Omit<StoredExam, "id" | "attempted" | "createdAt">): Promise<StoredExam> {
  return request("POST", "/api/exams", exam);
}

export async function apiDeleteExam(id: number): Promise<void> {
  return request("DELETE", `/api/exams/${id}`);
}

// ---------- Attempts ----------

export async function apiGetAttempts(): Promise<ExamAttempt[]> {
  return request("GET", "/api/attempts");
}

export async function apiGetAttemptById(id: string): Promise<ExamAttempt> {
  return request("GET", `/api/attempts/${id}`);
}

export async function apiSaveAttempt(attempt: ExamAttempt): Promise<void> {
  return request("POST", "/api/attempts", attempt);
}

// ---------- Progress ----------

export async function apiGetProgress(): Promise<UserProgress> {
  return request("GET", "/api/progress");
}

export async function apiGetQuestionStats(): Promise<Record<number, QuestionStat>> {
  return request("GET", "/api/progress/stats");
}

export async function apiUpdateQuestionStat(questionId: number, wasCorrect: boolean): Promise<void> {
  return request("POST", "/api/progress/stats", { questionId, wasCorrect });
}

export function apiGetDueForReview(questionIds: number[], stats: Record<number, QuestionStat>): number[] {
  const now = new Date();
  return questionIds.filter((id) => {
    const s = stats[id];
    if (!s) return true;
    return new Date(s.nextReview) <= now;
  });
}

// ---------- Badge catalog (không cần server) ----------

export const BADGE_CATALOG: Record<string, { label: string; icon: string; desc: string }> = {
  first_10:       { label: "Khởi đầu tốt",      icon: "⭐", desc: "Trả lời đúng 10 câu đầu tiên" },
  fifty_correct:  { label: "Học 50 câu",          icon: "🎯", desc: "Đã trả lời đúng 50 câu hỏi" },
  hundred_correct:{ label: "Trăm câu",            icon: "💯", desc: "Đã trả lời đúng 100 câu hỏi" },
  streak_3:       { label: "Liên tiếp 3 ngày",    icon: "🔥", desc: "Học liên tục 3 ngày" },
  streak_7:       { label: "Tuần lễ bùng cháy",   icon: "🚀", desc: "Học liên tục 7 ngày" },
  score_9:        { label: "Xuất sắc",             icon: "🏆", desc: "Đạt điểm 9+ trong một bài thi" },
  perfect:        { label: "Hoàn hảo",             icon: "💎", desc: "Đúng tất cả câu, không bỏ qua" },
};
