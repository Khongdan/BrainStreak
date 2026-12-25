import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen, BarChart3, FileText, Clock, ArrowRight, Trophy, Flame, Brain,
  Sparkles, Upload, Play, Target,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { subjectColors, difficultyColors } from "@/data/mockData";
import {
  apiGetExams, apiGetAttempts, apiGetProgress, apiGetQuestions,
  apiGetQuestionStats, apiGetDueForReview,
} from "@/lib/api";
import type { StoredExam, ExamAttempt, UserProgress } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";

const features = [
  {
    icon: BookOpen,
    title: "Ngân hàng câu hỏi",
    desc: "Tự tạo kho câu hỏi cho bất kỳ môn học, chủ đề nào. Hỗ trợ Import/Export JSON hàng loạt.",
    to: "/ngan-hang-cau-hoi",
    accent: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
  },
  {
    icon: FileText,
    title: "Thi thử & Luyện đề",
    desc: "Chế độ luyện tập tức thì hoặc thi mô phỏng tính giờ chuẩn xác.",
    to: "/thi-thu",
    accent: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
  {
    icon: BarChart3,
    title: "Thống kê thông minh",
    desc: "Theo dõi điểm số thật, chuỗi ngày học và các chủ đề hay sai theo SM-2.",
    to: "/thong-ke",
    accent: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
];

export default function HomePage() {
  const { user } = useAuth();
  const [attempts, setAttempts] = useState<ExamAttempt[]>([]);
  const [progress, setProgress] = useState<UserProgress>({ totalExp: 0, level: 1, streak: 0, lastStudyDate: "", badges: [] });
  const [exams, setExams] = useState<StoredExam[]>([]);
  const [dueIds, setDueIds] = useState<number[]>([]);

  useEffect(() => {
    if (!user) return;
    Promise.all([
      apiGetAttempts(),
      apiGetProgress(),
      apiGetExams(),
      apiGetQuestions(),
      apiGetQuestionStats(),
    ])
      .then(([atts, prog, exms, qs, stats]) => {
        setAttempts(atts);
        setProgress(prog);
        setExams(exms);
        setDueIds(apiGetDueForReview(qs.map((q) => q.id), stats));
      })
      .catch(() => {});
  }, [user]);

  const totalAttempts = attempts.length;
  const avgScore = totalAttempts
    ? (attempts.reduce((s, a) => s + a.score, 0) / totalAttempts).toFixed(1)
    : null;
  const expNeeded = progress.level * 200;
  const expPct = Math.min(100, Math.round((progress.totalExp / expNeeded) * 100));
  const dueCount = dueIds.length;
  const recentExams = exams.slice(0, 6);

  const stats = [
    { icon: FileText, label: "Tổng đề thi", value: String(exams.length), tone: "bg-violet-500/10 text-violet-600 dark:text-violet-400" },
    { icon: Target, label: "Bài đã làm", value: String(totalAttempts), tone: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" },
    { icon: BarChart3, label: "Điểm trung bình", value: avgScore ?? "—", tone: "bg-sky-500/10 text-sky-600 dark:text-sky-400" },
    { icon: Flame, label: "Chuỗi ngày học", value: `${progress.streak} ngày`, tone: "bg-amber-500/10 text-amber-600 dark:text-amber-400" },
  ];

  return (
    <div className="animate-fade-in">
      {/* Hero */}
      <section className="relative overflow-hidden gradient-hero border-b border-border/60">
        <div className="bg-dot-pattern absolute inset-0 opacity-40 pointer-events-none" aria-hidden="true" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-6">
              {user && (
                <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-card/80 backdrop-blur px-3.5 py-1.5 text-xs font-semibold text-primary shadow-sm">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Xin chào, {user.name.split(" ").pop()}!
                </div>
              )}

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-[1.15] tracking-tight text-foreground">
                Luyện thi thông minh –{" "}
                <span className="text-gradient">Giữ vững chuỗi học</span> mỗi ngày
              </h1>

              <p className="text-base sm:text-lg text-muted-foreground max-w-xl leading-relaxed">
                Mỗi tài khoản có kho câu hỏi và đề thi riêng cho bất kỳ môn học, bài học nào. Import JSON nhanh, thi thử và ôn theo lịch SM-2.
              </p>

              <div className="flex flex-wrap gap-3 pt-1">
                <Button
                  asChild
                  size="lg"
                  className="rounded-xl font-semibold gradient-primary text-white border-0 shadow-[0_8px_22px_-6px_rgba(124,58,237,0.55)] hover:opacity-95"
                >
                  <Link to="/thi-thu">
                    <Play className="mr-2 h-4 w-4 fill-current" />
                    Bắt đầu luyện tập
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="rounded-xl font-semibold bg-card/80">
                  <Link to="/ngan-hang-cau-hoi">
                    <Upload className="mr-2 h-4 w-4" />
                    Ngân hàng & Import JSON
                  </Link>
                </Button>
              </div>
            </div>

            {/* Live Progress Bento Card */}
            <div className="lg:col-span-5">
              <div className="surface-card p-6 space-y-5 bg-card/95 backdrop-blur">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl gradient-primary text-white shadow-md">
                      <Trophy className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">Cấp độ hiện tại</p>
                      <p className="text-xl font-extrabold text-foreground">Level {progress.level}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1.5 text-sm font-bold text-amber-600 dark:text-amber-400">
                    <Flame className="h-4 w-4" aria-hidden="true" />
                    {progress.streak} ngày
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-muted-foreground">Kinh nghiệm (EXP)</span>
                    <span className="text-foreground font-semibold">
                      {progress.totalExp} / {expNeeded}
                    </span>
                  </div>
                  <Progress value={expPct} className="h-2.5 rounded-full" />
                  <p className="text-xs text-muted-foreground">
                    Còn <strong className="text-foreground">{Math.max(0, expNeeded - progress.totalExp)} EXP</strong> để lên Level {progress.level + 1}
                  </p>
                </div>

                <div className="rounded-xl border border-border bg-muted/50 p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                      <Brain className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-foreground">
                        {dueCount > 0 ? `${dueCount} câu đến hạn ôn` : "Chưa có câu cần ôn"}
                      </p>
                      <p className="text-xs text-muted-foreground">Theo lịch SM-2</p>
                    </div>
                  </div>
                  <Button size="sm" variant="secondary" asChild className="rounded-xl shrink-0">
                    <Link to={dueCount > 0 ? `/lam-bai/custom?ids=${dueIds.slice(0, 20).join(",")}` : "/ngan-hang-cau-hoi"}>
                      {dueCount > 0 ? "Ôn ngay" : "Thêm câu"}
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((s) => (
            <div key={s.label} className="surface-card card-hover p-4 sm:p-5 flex items-center gap-3.5">
              <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${s.tone}`}>
                <s.icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-2xl font-extrabold tracking-tight text-foreground">{s.value}</p>
                <p className="text-xs sm:text-sm text-muted-foreground truncate">{s.label}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-6">
          <h2 className="text-2xl font-extrabold tracking-tight text-foreground">Khám phá công cụ học</h2>
          <p className="text-sm text-muted-foreground mt-1">Tất cả những gì bạn cần để tự xây kho đề và ôn luyện hiệu quả.</p>
        </div>
        <div className="grid md:grid-cols-3 gap-5">
          {features.map((f) => (
            <Link key={f.title} to={f.to} className="group">
              <div className="surface-card card-hover h-full p-6 flex flex-col space-y-4">
                <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${f.accent}`}>
                  <f.icon className="h-6 w-6" aria-hidden="true" />
                </div>
                <div className="space-y-1.5 flex-1">
                  <h3 className="text-lg font-bold text-foreground group-hover:text-primary transition-colors">
                    {f.title}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
                </div>
                <span className="inline-flex items-center text-sm font-semibold text-primary">
                  Mở ngay <ArrowRight className="ml-1.5 h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Recent Exams */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-foreground">Đề thi của bạn</h2>
            <p className="text-sm text-muted-foreground mt-1">Tiếp tục luyện hoặc tạo bộ đề mới.</p>
          </div>
          <Button variant="ghost" asChild className="rounded-xl text-primary hover:text-primary hover:bg-primary/10">
            <Link to="/thi-thu">Xem tất cả <ArrowRight className="ml-1 h-4 w-4" /></Link>
          </Button>
        </div>

        {recentExams.length === 0 ? (
          <div className="surface-card p-10 text-center space-y-3">
            <FileText className="h-10 w-10 mx-auto text-muted-foreground/40" aria-hidden="true" />
            <p className="font-semibold text-foreground">Chưa có đề thi nào</p>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              Hãy thêm câu hỏi hoặc Import file JSON theo chủ đề, sau đó tạo đề thi đầu tiên cho riêng bạn.
            </p>
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              <Button asChild size="sm" className="rounded-xl">
                <Link to="/ngan-hang-cau-hoi">Import JSON</Link>
              </Button>
              <Button asChild size="sm" variant="outline" className="rounded-xl">
                <Link to="/tao-de">Tạo đề mới</Link>
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {recentExams.map((exam) => {
              const lastAttempt = attempts
                .filter((a) => a.examId === exam.id)
                .sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];
              return (
                <div key={exam.id} className="surface-card card-hover p-5 flex flex-col gap-3.5">
                  <div className="space-y-2">
                    <h3 className="font-bold text-foreground line-clamp-1">{exam.title}</h3>
                    <div className="flex gap-1.5 flex-wrap">
                      <Badge variant="secondary" className={`rounded-lg ${subjectColors[exam.subject] ?? ""}`}>{exam.subject}</Badge>
                      <Badge variant="secondary" className={`rounded-lg ${difficultyColors[exam.difficulty] ?? ""}`}>{exam.difficulty}</Badge>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-xs font-medium text-muted-foreground">
                    <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" aria-hidden="true" />{exam.duration} phút</span>
                    <span className="flex items-center gap-1"><FileText className="h-3.5 w-3.5" aria-hidden="true" />{exam.questionCount} câu</span>
                  </div>
                  {lastAttempt && (
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground">Lần trước</span>
                        <span className={`font-bold ${lastAttempt.score >= 8 ? "text-emerald-600 dark:text-emerald-400" : lastAttempt.score >= 5 ? "text-amber-600 dark:text-amber-400" : "text-destructive"}`}>
                          {lastAttempt.score}/10
                        </span>
                      </div>
                      <Progress value={lastAttempt.score * 10} className="h-1.5" />
                    </div>
                  )}
                  <Button className="w-full rounded-xl mt-auto font-semibold" size="sm" asChild>
                    <Link to={`/lam-bai/${exam.id}`}>{lastAttempt ? "Làm lại" : "Bắt đầu"}</Link>
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
