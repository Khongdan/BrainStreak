import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Clock, FileText, BarChart3, Search, Plus, Trash2, Loader2, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { subjectColors, difficultyColors } from "@/data/mockData";
import { apiGetExams, apiDeleteExam, apiGetAttempts } from "@/lib/api";
import type { StoredExam, ExamAttempt } from "@/lib/api";

export default function ExamListPage() {
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [filterSubject, setFilterSubject] = useState("all");
  const [customExams, setCustomExams] = useState<StoredExam[]>([]);
  const [attempts, setAttempts] = useState<ExamAttempt[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const [custom, atts] = await Promise.all([apiGetExams(), apiGetAttempts()]);
      setCustomExams(custom);
      setAttempts(atts);
      setLoading(false);
    }
    load();
  }, []);

  const allExams = customExams;
  const availableSubjects = Array.from(new Set(allExams.map((e) => e.subject).filter(Boolean))).sort((a, b) => a.localeCompare(b, "vi"));

  const filtered = allExams.filter((e) => {
    const modeOk = tab === "all" || e.mode === tab;
    const searchOk = !search || e.title.toLowerCase().includes(search.toLowerCase());
    const subjectOk = filterSubject === "all" || e.subject === filterSubject;
    return modeOk && searchOk && subjectOk;
  });

  const getLastScore = (examId: number) => {
    const a = attempts.filter((at) => at.examId === examId).sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];
    return a?.score;
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Bạn chắc chắn muốn xóa đề thi này?")) return;
    await apiDeleteExam(id);
    setCustomExams((prev) => prev.filter((e) => e.id !== id));
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">Thi thử & Luyện đề</h1>
          <p className="text-sm text-muted-foreground mt-1">Tự tạo và quản lý các bài thi cho bất kỳ môn học, bài học nào.</p>
        </div>
        <Button asChild className="rounded-xl gradient-primary text-white border-0 shadow-sm hover:opacity-95 font-semibold">
          <Link to="/tao-de"><Plus className="mr-2 h-4 w-4" />Tạo đề mới</Link>
        </Button>
      </div>

      {/* Filters toolbar */}
      <div className="surface-card p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <Input placeholder="Tìm kiếm đề thi..." className="pl-10 rounded-xl h-10" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={filterSubject} onValueChange={setFilterSubject}>
          <SelectTrigger className="w-[150px] rounded-xl h-10"><SelectValue placeholder="Môn học" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả môn</SelectItem>
            {availableSubjects.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="rounded-xl bg-muted p-1 h-10">
            <TabsTrigger value="all" className="rounded-lg text-xs sm:text-sm font-medium">Tất cả</TabsTrigger>
            <TabsTrigger value="practice" className="rounded-lg text-xs sm:text-sm font-medium">Luyện tập</TabsTrigger>
            <TabsTrigger value="simulation" className="rounded-lg text-xs sm:text-sm font-medium">Mô phỏng</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Exam grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((exam) => {
          const lastScore = getLastScore(exam.id);
          const isSim = exam.mode === "simulation";
          return (
            <div key={exam.id} className="surface-card card-hover overflow-hidden flex flex-col">
              <div className={`h-1.5 w-full ${isSim ? "bg-rose-500" : "bg-primary"}`} aria-hidden="true" />
              <div className="p-5 flex flex-col flex-1 gap-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-2 flex-1 min-w-0">
                    <h3 className="font-bold text-foreground leading-snug line-clamp-2">{exam.title}</h3>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant="secondary" className={`rounded-lg ${subjectColors[exam.subject] ?? ""}`}>{exam.subject}</Badge>
                      <Badge variant="secondary" className={`rounded-lg ${difficultyColors[exam.difficulty] ?? ""}`}>{exam.difficulty}</Badge>
                      <Badge variant={isSim ? "destructive" : "outline"} className="rounded-lg text-xs">
                        {isSim ? "Mô phỏng" : "Luyện tập"}
                      </Badge>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Xóa đề thi"
                    className="shrink-0 h-8 w-8 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                    onClick={() => handleDelete(exam.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>

                <div className="flex gap-4 text-xs font-medium text-muted-foreground">
                  <span className="flex items-center gap-1"><FileText className="h-3.5 w-3.5" aria-hidden="true" />{exam.questionCount} câu</span>
                  <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" aria-hidden="true" />{exam.duration} phút</span>
                </div>

                {lastScore !== undefined && (
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">Lần gần nhất</span>
                      <span className={`font-bold ${lastScore >= 8 ? "text-emerald-600 dark:text-emerald-400" : lastScore >= 5 ? "text-amber-600 dark:text-amber-400" : "text-destructive"}`}>
                        {lastScore}/10
                      </span>
                    </div>
                    <Progress value={(lastScore / 10) * 100} className="h-1.5" />
                  </div>
                )}

                <div className="mt-auto flex gap-2">
                  <Button asChild className="flex-1 rounded-xl font-semibold" size="sm">
                    <Link to={`/lam-bai/${exam.id}`}>
                      <Play className="mr-1.5 h-3.5 w-3.5 fill-current" />
                      {lastScore !== undefined ? "Làm lại" : "Bắt đầu"}
                    </Link>
                  </Button>
                  {lastScore !== undefined && (
                    <Button asChild variant="outline" size="sm" className="rounded-xl" aria-label="Xem thống kê">
                      <Link to="/thong-ke"><BarChart3 className="h-4 w-4" /></Link>
                    </Button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="surface-card text-center py-14 text-muted-foreground space-y-3">
          <FileText className="h-10 w-10 mx-auto opacity-30" aria-hidden="true" />
          <p className="font-semibold text-foreground">Chưa có đề thi nào</p>
          <p className="text-sm">Tạo đề thi đầu tiên từ kho câu hỏi của bạn.</p>
          <Button asChild size="sm" className="rounded-xl">
            <Link to="/tao-de"><Plus className="mr-2 h-4 w-4" />Tạo đề mới</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
