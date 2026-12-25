import { useState, useEffect, useMemo } from "react";
import { BookOpen, BarChart3, Flame, Clock, ArrowRight, Trophy, Star, Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from "recharts";
import { subjectColors } from "@/data/mockData";
import { apiGetAttempts, apiGetProgress, apiGetQuestions, apiGetQuestionStats, BADGE_CATALOG } from "@/lib/api";
import type { ExamAttempt, UserProgress, QuestionStat, StoredQuestion } from "@/lib/api";
import { Link } from "react-router-dom";

const COLORS = ["#7C3AED", "#059669", "#F59E0B", "#0EA5E9", "#EC4899", "#6366F1"];

export default function StatisticsPage() {
  const [range, setRange] = useState("30");
  const [loading, setLoading] = useState(true);
  const [attempts, setAttempts] = useState<ExamAttempt[]>([]);
  const [questions, setQuestions] = useState<StoredQuestion[]>([]);
  const [progress, setProgress] = useState<UserProgress>({ totalExp: 0, level: 1, streak: 0, lastStudyDate: "", badges: [] });
  const [qStats, setQStats] = useState<Record<number, QuestionStat>>({});

  useEffect(() => {
    async function load() {
      const [atts, prog, qs, stats] = await Promise.all([
        apiGetAttempts(),
        apiGetProgress(),
        apiGetQuestions(),
        apiGetQuestionStats(),
      ]);
      setAttempts(atts);
      setProgress(prog);
      setQuestions(qs);
      setQStats(stats);
      setLoading(false);
    }
    load();
  }, []);

  const rangeDays = Number(range);

  const scoreOverTime = useMemo(() => {
    const cutoff = Date.now() - rangeDays * 86400000;
    const filtered = attempts
      .filter((a) => new Date(a.startedAt).getTime() >= cutoff)
      .sort((a, b) => a.startedAt.localeCompare(b.startedAt));
    return filtered.map((a) => ({
      date: new Date(a.startedAt).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" }),
      score: a.score,
    }));
  }, [attempts, rangeDays]);

  const accuracyBySubject = useMemo(() => {
    const map = new Map<string, { correct: number; total: number }>();
    attempts.forEach((a) => {
      const key = a.subject || "Khác";
      const cur = map.get(key) ?? { correct: 0, total: 0 };
      cur.correct += a.correct;
      cur.total += a.correct + a.wrong + a.skipped;
      map.set(key, cur);
    });
    return Array.from(map.entries()).map(([subject, v]) => ({
      subject,
      accuracy: v.total > 0 ? Math.round((v.correct / v.total) * 100) : 0,
    }));
  }, [attempts]);

  const weakTopics = useMemo(() => {
    const qMap = new Map(questions.map((q) => [q.id, q]));
    const topicMap = new Map<string, { topic: string; subject: string; correct: number; attempts: number; qIds: Set<number> }>();
    Object.values(qStats).forEach((s) => {
      const q = qMap.get(s.questionId);
      if (!q) return;
      const key = `${q.subject}::${q.topic}`;
      const cur = topicMap.get(key) ?? { topic: q.topic, subject: q.subject, correct: 0, attempts: 0, qIds: new Set() };
      cur.correct += s.correct;
      cur.attempts += s.attempts;
      cur.qIds.add(q.id);
      topicMap.set(key, cur);
    });
    return Array.from(topicMap.values())
      .filter((t) => t.attempts > 0)
      .map((t) => ({
        topic: t.topic,
        subject: t.subject,
        questionCount: t.qIds.size,
        accuracy: Math.round((t.correct / t.attempts) * 100),
        qIds: Array.from(t.qIds),
      }))
      .sort((a, b) => a.accuracy - b.accuracy)
      .slice(0, 6);
  }, [questions, qStats]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const totalAttempts = attempts.length;
  const avgScore = totalAttempts
    ? (attempts.reduce((s, a) => s + a.score, 0) / totalAttempts).toFixed(1)
    : "—";
  const totalTime = attempts.reduce((s, a) => s + a.durationSeconds, 0);
  const totalTimeStr = `${Math.floor(totalTime / 3600)}h ${Math.floor((totalTime % 3600) / 60)}m`;

  const recentHistory = attempts.slice(0, 8).map((a) => ({
    date: new Date(a.startedAt).toLocaleDateString("vi-VN"),
    exam: a.examTitle,
    subject: a.subject,
    score: a.score,
    time: `${Math.floor(a.durationSeconds / 60)}:${(a.durationSeconds % 60).toString().padStart(2, "0")}`,
    mode: a.mode === "simulation" ? "Thi mô phỏng" : "Luyện tập",
  }));

  const qById = new Map(questions.map((q) => [q.id, q]));
  const worstQuestions = Object.values(qStats)
    .filter((s) => s.attempts >= 1)
    .sort((a, b) => (a.correct / a.attempts) - (b.correct / b.attempts))
    .slice(0, 5);

  const summaryCards = [
    { icon: BookOpen, label: "Tổng bài đã làm", value: String(totalAttempts), tone: "bg-violet-500/10 text-violet-600 dark:text-violet-400" },
    { icon: BarChart3, label: "Điểm trung bình", value: String(avgScore), tone: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" },
    { icon: Flame, label: "Streak hiện tại", value: `${progress.streak} ngày`, tone: "bg-amber-500/10 text-amber-600 dark:text-amber-400" },
    { icon: Clock, label: "Thời gian học", value: totalTimeStr, tone: "bg-sky-500/10 text-sky-600 dark:text-sky-400" },
  ];

  const EmptyChart = ({ msg }: { msg: string }) => (
    <div className="flex flex-col items-center justify-center h-[280px] text-muted-foreground space-y-3">
      <BarChart3 className="h-10 w-10 opacity-20" />
      <p className="text-sm">{msg}</p>
      <Button size="sm" asChild variant="outline" className="rounded-xl"><Link to="/thi-thu">Bắt đầu ngay</Link></Button>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">Thống kê học tập</h1>
        <p className="text-sm text-muted-foreground mt-1">Toàn bộ số liệu được tính trực tiếp từ kết quả làm bài thật của bạn.</p>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {summaryCards.map((s) => (
          <div key={s.label} className="surface-card card-hover p-4 sm:p-5 flex items-center gap-3.5">
            <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${s.tone}`}>
              <s.icon className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-2xl font-extrabold text-foreground">{s.value}</p>
              <p className="text-xs sm:text-sm text-muted-foreground">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Level & Badges */}
      <div className="grid lg:grid-cols-2 gap-4">
        <Card className="surface-card">
          <CardContent className="p-6">
            <div className="flex items-center gap-2.5 mb-4">
              <Trophy className="h-5 w-5 text-primary" aria-hidden="true" />
              <h3 className="font-bold text-foreground">Cấp độ & Kinh nghiệm</h3>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-2xl font-extrabold text-primary">Level {progress.level}</span>
                <span className="text-sm font-medium text-muted-foreground">{progress.totalExp} / {progress.level * 200} EXP</span>
              </div>
              <Progress value={(progress.totalExp / (progress.level * 200)) * 100} className="h-3 rounded-full" />
              <p className="text-sm text-muted-foreground flex items-center gap-1.5">
                <Flame className="h-4 w-4 text-amber-500" aria-hidden="true" />
                Streak {progress.streak} ngày liên tiếp
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="surface-card">
          <CardContent className="p-6">
            <div className="flex items-center gap-2.5 mb-4">
              <Star className="h-5 w-5 text-primary" aria-hidden="true" />
              <h3 className="font-bold text-foreground">Huy hiệu đạt được ({progress.badges.length})</h3>
            </div>
            {progress.badges.length === 0 ? (
              <p className="text-sm text-muted-foreground">Hãy hoàn thành bài thi để nhận huy hiệu đầu tiên!</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {progress.badges.map((bid) => {
                  const b = BADGE_CATALOG[bid];
                  return b ? (
                    <div key={bid} className="flex items-center gap-2 rounded-xl bg-muted px-3 py-2" title={b.desc}>
                      <span className="text-lg">{b.icon}</span>
                      <div>
                        <p className="text-xs font-semibold">{b.label}</p>
                        <p className="text-xs text-muted-foreground">{b.desc}</p>
                      </div>
                    </div>
                  ) : null;
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="surface-card">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-foreground">Điểm theo thời gian</h3>
              <Tabs value={range} onValueChange={setRange}>
                <TabsList className="h-8 rounded-lg">
                  <TabsTrigger value="7" className="text-xs px-2 h-6">7 ngày</TabsTrigger>
                  <TabsTrigger value="30" className="text-xs px-2 h-6">30 ngày</TabsTrigger>
                  <TabsTrigger value="90" className="text-xs px-2 h-6">3 tháng</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
            {scoreOverTime.length === 0 ? (
              <EmptyChart msg="Chưa có dữ liệu — hãy hoàn thành bài thi đầu tiên!" />
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={scoreOverTime}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 10]} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="score" name="Điểm" stroke="#7C3AED" strokeWidth={2.5} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="surface-card">
          <CardContent className="p-6">
            <h3 className="text-lg font-bold text-foreground mb-4">Tỉ lệ đúng theo môn</h3>
            {accuracyBySubject.length === 0 ? (
              <EmptyChart msg="Hoàn thành bài thi để xem tỉ lệ đúng theo môn!" />
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={accuracyBySubject} layout="vertical" margin={{ left: 60 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis type="number" domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                  <YAxis type="category" dataKey="subject" tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(v: number) => `${v}%`} />
                  <Bar dataKey="accuracy" name="Tỉ lệ đúng" radius={[0, 6, 6, 0]} maxBarSize={22}>
                    {accuracyBySubject.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent History */}
      {recentHistory.length > 0 && (
        <Card className="surface-card">
          <CardContent className="p-6">
            <h3 className="text-lg font-bold text-foreground mb-4">Lịch sử gần đây</h3>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Ngày</TableHead>
                    <TableHead>Tên bài thi</TableHead>
                    <TableHead>Môn</TableHead>
                    <TableHead>Điểm</TableHead>
                    <TableHead>Thời gian</TableHead>
                    <TableHead>Chế độ</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentHistory.map((h, i) => (
                    <TableRow key={i}>
                      <TableCell className="text-sm">{h.date}</TableCell>
                      <TableCell className="text-sm font-medium">{h.exam}</TableCell>
                      <TableCell><Badge variant="secondary" className={subjectColors[h.subject] ?? ""}>{h.subject}</Badge></TableCell>
                      <TableCell>
                        <span className={`font-semibold ${h.score >= 8 ? "text-emerald-600 dark:text-emerald-400" : h.score >= 5 ? "text-amber-600 dark:text-amber-400" : "text-destructive"}`}>
                          {h.score}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm">{h.time}</TableCell>
                      <TableCell><Badge variant="outline">{h.mode}</Badge></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Spaced Repetition */}
      {worstQuestions.length > 0 && (
        <Card className="surface-card">
          <CardContent className="p-6">
            <h3 className="text-lg font-bold text-foreground mb-4">Câu hỏi hay sai nhất (Spaced Repetition)</h3>
            <div className="space-y-3">
              {worstQuestions.map((s) => {
                const q = qById.get(s.questionId);
                return (
                  <div key={s.questionId} className="flex items-center justify-between gap-3 rounded-xl border border-border p-4">
                    <div className="min-w-0">
                      <p className="font-medium text-foreground text-sm line-clamp-1">{q ? q.text : `Câu #${s.questionId}`}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Đúng: <span className="text-destructive font-medium">{Math.round((s.correct / s.attempts) * 100)}%</span>
                        &nbsp;·&nbsp;{s.attempts} lần làm
                        &nbsp;·&nbsp;Ôn tiếp: {new Date(s.nextReview).toLocaleDateString("vi-VN")}
                      </p>
                    </div>
                    <Badge variant="secondary" className="shrink-0 bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400">Cần ôn</Badge>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Weak Topics */}
      <Card className="surface-card">
        <CardContent className="p-6">
          <h3 className="text-lg font-bold text-foreground mb-4">Chủ đề cần ôn lại</h3>
          {weakTopics.length === 0 ? (
            <p className="text-sm text-muted-foreground">Chưa có thống kê theo chủ đề. Hãy thêm câu hỏi và làm bài để hệ thống phân tích.</p>
          ) : (
            <div className="space-y-3">
              {weakTopics.map((t) => (
                <div key={`${t.subject}-${t.topic}`} className="flex items-center justify-between gap-3 rounded-xl border border-border p-4">
                  <div>
                    <p className="font-medium text-foreground">{t.topic}</p>
                    <p className="text-sm text-muted-foreground">{t.subject} · {t.questionCount} câu · Tỉ lệ đúng: <span className="text-destructive font-medium">{t.accuracy}%</span></p>
                  </div>
                  <Button size="sm" asChild className="rounded-xl shrink-0">
                    <Link to={`/lam-bai/custom?ids=${t.qIds.join(",")}`}>Luyện ngay <ArrowRight className="ml-1 h-3 w-3" /></Link>
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
