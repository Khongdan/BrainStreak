import { useState, useEffect, useMemo } from "react";
import {
  Search, Trash2, Plus, Filter, RotateCcw, ChevronDown, ChevronUp,
  Brain, Loader2, Upload, Download, Pencil, FileJson, AlertCircle, CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { subjects, subjectColors, difficultyColors } from "@/data/mockData";
import {
  apiGetQuestions, apiDeleteQuestion, apiUpdateQuestion,
  apiBulkSaveQuestions, apiExportQuestions, apiGetQuestionStats, apiGetDueForReview,
} from "@/lib/api";
import type { StoredQuestion, QuestionStat } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";

const PAGE_SIZE = 12;

interface ParsedPreview {
  rawList: Array<Partial<Omit<StoredQuestion, "id" | "createdAt">>>;
  fileDefaults: { subject?: string; topic?: string; difficulty?: string; year?: number };
  validCount: number;
  errors: string[];
  fileName: string;
}

const SAMPLE_TEMPLATES = [
  {
    label: "JSON theo chủ đề",
    desc: "Khuyên dùng — đặt môn/chủ đề chung 1 lần",
    href: "/templates/mau-cau-hoi-theo-chu-de.json",
    file: "mau-cau-hoi-theo-chu-de.json",
  },
  {
    label: "JSON nhiều môn",
    desc: "Dạng mảng — mỗi câu tự khai báo môn/bài riêng",
    href: "/templates/mau-cau-hoi-mang-don.json",
    file: "mau-cau-hoi-mang-don.json",
  },
  {
    label: "CSV (Excel)",
    desc: "Mở & chỉnh sửa nhanh bằng Excel/Google Sheets",
    href: "/templates/mau-cau-hoi.csv",
    file: "mau-cau-hoi.csv",
  },
];

function validatePreviewItem(item: Partial<Omit<StoredQuestion, "id" | "createdAt">>, idx: number): string | null {
  if (!item || typeof item !== "object") return `Câu ${idx}: dữ liệu không phải object`;
  if (!String(item.text ?? "").trim()) return `Câu ${idx}: thiếu nội dung (text)`;
  if (!Array.isArray(item.options) || item.options.filter((o) => String(o ?? "").trim()).length < 2) {
    return `Câu ${idx}: cần ít nhất 2 đáp án (options)`;
  }
  const optsLen = item.options.filter((o) => String(o ?? "").trim()).length;
  const ca = Number(item.correctAnswer);
  if (!Number.isInteger(ca) || ca < 0 || ca >= optsLen) {
    return `Câu ${idx}: correctAnswer phải là số nguyên từ 0 đến ${optsLen - 1}`;
  }
  return null;
}

export default function QuestionBankPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [customQuestions, setCustomQuestions] = useState<StoredQuestion[]>([]);
  const [qStats, setQStats] = useState<Record<number, QuestionStat>>({});
  const [selected, setSelected] = useState<number[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterSubject, setFilterSubject] = useState("all");
  const [filterTopic, setFilterTopic] = useState("all");
  const [filterDiff, setFilterDiff] = useState("all");
  const [filterTab, setFilterTab] = useState("all");
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  // Import JSON modal state
  const [importOpen, setImportOpen] = useState(false);
  const [importSubject, setImportSubject] = useState("");
  const [importTopic, setImportTopic] = useState("");
  const [importDiff, setImportDiff] = useState("Trung bình");
  const [preview, setPreview] = useState<ParsedPreview | null>(null);
  const [importing, setImporting] = useState(false);

  // Edit question modal state
  const [editing, setEditing] = useState<StoredQuestion | null>(null);
  const [editSaving, setEditSaving] = useState(false);

  useEffect(() => {
    async function load() {
      const [custom, stats] = await Promise.all([apiGetQuestions(), apiGetQuestionStats()]);
      setCustomQuestions(custom);
      setQStats(stats);
      setLoading(false);
    }
    load();
  }, []);

  const allQuestions = customQuestions;

  const topics = useMemo(() => {
    const set = new Set<string>();
    allQuestions.forEach((q) => {
      if (filterSubject === "all" || q.subject === filterSubject) {
        if (q.topic) set.add(q.topic);
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, "vi"));
  }, [allQuestions, filterSubject]);

  const subjectOptions = useMemo(() => {
    const set = new Set<string>();
    allQuestions.forEach((q) => { if (q.subject) set.add(q.subject); });
    return Array.from(set).sort((a, b) => a.localeCompare(b, "vi"));
  }, [allQuestions]);

  const dueIds = apiGetDueForReview(allQuestions.map((q) => q.id), qStats);

  const filtered = allQuestions.filter((q) => {
    const searchOk =
      !searchTerm ||
      q.text.toLowerCase().includes(searchTerm.toLowerCase()) ||
      q.topic.toLowerCase().includes(searchTerm.toLowerCase());
    const subOk = filterSubject === "all" || q.subject === filterSubject;
    const topicOk = filterTopic === "all" || q.topic === filterTopic;
    const diffOk = filterDiff === "all" || q.difficulty === filterDiff;
    const stat = qStats[q.id];
    let tabOk = true;
    if (filterTab === "unseen") tabOk = !stat || stat.attempts === 0;
    if (filterTab === "weak") tabOk = !!stat && stat.attempts > 0 && (stat.correct / stat.attempts) < 0.6;
    if (filterTab === "mastered") tabOk = !!stat && stat.attempts >= 2 && (stat.correct / stat.attempts) >= 0.8;
    if (filterTab === "due") tabOk = dueIds.includes(q.id);
    return searchOk && subOk && topicOk && diffOk && tabOk;
  });

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const toggleSelect = (id: number) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  };

  const handleDelete = async (q: StoredQuestion) => {
    if (!window.confirm("Bạn chắc chắn muốn xóa câu hỏi này?")) return;
    await apiDeleteQuestion(q.id);
    setCustomQuestions((prev) => prev.filter((item) => item.id !== q.id));
    setSelected((prev) => prev.filter((id) => id !== q.id));
    toast({ title: "Đã xóa câu hỏi" });
  };

  const handleSaveEdit = async () => {
    if (!editing) return;
    const cleanedOpts = editing.options.map((o) => o.trim()).filter(Boolean);
    if (!editing.text.trim() || cleanedOpts.length < 2) {
      toast({ variant: "destructive", title: "Dữ liệu chưa hợp lệ", description: "Cần nội dung câu hỏi và ít nhất 2 đáp án." });
      return;
    }
    setEditSaving(true);
    try {
      const updated = await apiUpdateQuestion(editing.id, {
        text: editing.text.trim(),
        options: cleanedOpts,
        correctAnswer: Math.min(editing.correctAnswer, cleanedOpts.length - 1),
        subject: editing.subject.trim() || "Khác",
        difficulty: editing.difficulty || "Trung bình",
        topic: editing.topic.trim() || "Chung",
        year: editing.year || new Date().getFullYear(),
        explanation: editing.explanation || "",
        isCustom: true,
      });
      setCustomQuestions((prev) => prev.map((q) => (q.id === updated.id ? updated : q)));
      setEditing(null);
      toast({ title: "Đã cập nhật câu hỏi" });
    } catch (err: unknown) {
      toast({ variant: "destructive", title: "Lỗi cập nhật", description: err instanceof Error ? err.message : "Lỗi server" });
    } finally {
      setEditSaving(false);
    }
  };

  const handlePracticeSelected = () => {
    if (selected.length === 0) return;
    navigate(`/lam-bai/custom?ids=${selected.join(",")}`);
  };

  const handleExportJSON = async () => {
    try {
      const payload = await apiExportQuestions(filterSubject, filterTopic);
      if (payload.count === 0) {
        toast({ variant: "destructive", title: "Chưa có câu hỏi để xuất" });
        return;
      }
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const slug = [filterSubject !== "all" ? filterSubject : "tat-ca", filterTopic !== "all" ? filterTopic : ""]
        .filter(Boolean)
        .join("-")
        .toLowerCase()
        .replace(/\s+/g, "-");
      a.download = `brainstreak-${slug}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast({ title: "Đã xuất file JSON", description: `${payload.count} câu hỏi` });
    } catch (err: unknown) {
      toast({ variant: "destructive", title: "Lỗi xuất JSON", description: err instanceof Error ? err.message : "Lỗi server" });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const rawList = Array.isArray(parsed) ? parsed : parsed?.questions;
        if (!Array.isArray(rawList) || rawList.length === 0) {
          setPreview({ rawList: [], fileDefaults: {}, validCount: 0, errors: ["File JSON phải là mảng câu hỏi hoặc object có trường \"questions\""], fileName: file.name });
          return;
        }
        const fileDefaults = Array.isArray(parsed)
          ? {}
          : {
              subject: typeof parsed.subject === "string" ? parsed.subject : undefined,
              topic: typeof parsed.topic === "string" ? parsed.topic : undefined,
              difficulty: typeof parsed.difficulty === "string" ? parsed.difficulty : undefined,
              year: Number(parsed.year) || undefined,
            };
        if (fileDefaults.subject && !importSubject) setImportSubject(fileDefaults.subject);
        if (fileDefaults.topic && !importTopic) setImportTopic(fileDefaults.topic);
        if (fileDefaults.difficulty) setImportDiff(fileDefaults.difficulty);

        const errors: string[] = [];
        let validCount = 0;
        rawList.forEach((item, i) => {
          const err = validatePreviewItem(item, i + 1);
          if (err) errors.push(err);
          else validCount++;
        });
        setPreview({ rawList, fileDefaults, validCount, errors, fileName: file.name });
      } catch {
        setPreview({ rawList: [], fileDefaults: {}, validCount: 0, errors: ["File JSON không đúng cú pháp"], fileName: file.name });
      }
    };
    reader.readAsText(file, "UTF-8");
    e.target.value = "";
  };

  const handleConfirmImport = async () => {
    if (!preview || preview.validCount === 0) return;
    setImporting(true);
    try {
      const result = await apiBulkSaveQuestions({
        subject: importSubject.trim() || preview.fileDefaults.subject || "Khác",
        topic: importTopic.trim() || preview.fileDefaults.topic || "Chung",
        difficulty: importDiff || preview.fileDefaults.difficulty || "Trung bình",
        year: preview.fileDefaults.year,
        questions: preview.rawList,
      });
      setCustomQuestions((prev) => [...result.questions, ...prev]);
      setImportOpen(false);
      setPreview(null);
      setImportSubject("");
      setImportTopic("");
      toast({
        title: `Đã import ${result.added} câu hỏi`,
        description: result.failed > 0 ? `Bỏ qua ${result.failed} câu lỗi` : "Đã lưu vào ngân hàng câu hỏi",
      });
    } catch (err: unknown) {
      toast({ variant: "destructive", title: "Import thất bại", description: err instanceof Error ? err.message : "Lỗi server" });
    } finally {
      setImporting(false);
    }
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
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">Ngân hàng câu hỏi</h1>
          <p className="text-sm text-muted-foreground mt-1">Kho câu hỏi riêng cho tài khoản của bạn — hỗ trợ Import/Export JSON theo từng chủ đề, bài học.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {selected.length > 0 && (
            <Button onClick={handlePracticeSelected} className="rounded-xl gradient-primary text-white border-0 font-semibold">
              <Brain className="mr-2 h-4 w-4" />Luyện {selected.length} câu đã chọn
            </Button>
          )}
          <Button variant="outline" className="rounded-xl bg-card" onClick={() => setImportOpen(true)}>
            <Upload className="mr-2 h-4 w-4" />Import JSON
          </Button>
          <Button variant="outline" className="rounded-xl bg-card" onClick={handleExportJSON}>
            <Download className="mr-2 h-4 w-4" />Export JSON
          </Button>
          <Button variant="outline" className="rounded-xl bg-card" onClick={() => navigate("/tao-de")}>
            <Plus className="mr-2 h-4 w-4" />Thêm câu hỏi
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="surface-card p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <Input
            placeholder="Tìm câu hỏi, chủ đề..."
            className="pl-10 rounded-xl h-10"
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
          />
        </div>
        <Select value={filterSubject} onValueChange={(v) => { setFilterSubject(v); setFilterTopic("all"); setPage(1); }}>
          <SelectTrigger className="w-[150px] rounded-xl h-10"><SelectValue placeholder="Môn học" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả môn</SelectItem>
            {subjectOptions.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterTopic} onValueChange={(v) => { setFilterTopic(v); setPage(1); }}>
          <SelectTrigger className="w-[160px] rounded-xl h-10"><SelectValue placeholder="Chủ đề" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả chủ đề</SelectItem>
            {topics.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterDiff} onValueChange={(v) => { setFilterDiff(v); setPage(1); }}>
          <SelectTrigger className="w-[130px] rounded-xl h-10"><SelectValue placeholder="Độ khó" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả</SelectItem>
            <SelectItem value="Dễ">Dễ</SelectItem>
            <SelectItem value="Trung bình">Trung bình</SelectItem>
            <SelectItem value="Khó">Khó</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Tabs value={filterTab} onValueChange={(v) => { setFilterTab(v); setPage(1); }}>
        <TabsList className="rounded-xl bg-muted p-1">
          <TabsTrigger value="all" className="rounded-lg">Tất cả ({allQuestions.length})</TabsTrigger>
          <TabsTrigger value="unseen" className="rounded-lg">Chưa học</TabsTrigger>
          <TabsTrigger value="weak" className="rounded-lg">Hay sai</TabsTrigger>
          <TabsTrigger value="mastered" className="rounded-lg">Thành thục</TabsTrigger>
          <TabsTrigger value="due" className="rounded-lg">Cần ôn ({dueIds.length})</TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Question list */}
      <div className="space-y-3">
        {paginated.map((q) => {
          const stat = qStats[q.id];
          const acc = stat ? Math.round((stat.correct / stat.attempts) * 100) : null;
          const isExpanded = expandedId === q.id;
          return (
            <Card key={q.id} className="surface-card transition-all duration-150 hover:border-primary/35">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <Checkbox checked={selected.includes(q.id)} onCheckedChange={() => toggleSelect(q.id)} className="mt-1" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className={`text-sm font-medium text-foreground ${isExpanded ? "" : "line-clamp-2"}`}>{q.text}</p>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button onClick={() => setExpandedId(isExpanded ? null : q.id)} aria-label="Xem chi tiết" className="text-muted-foreground hover:text-foreground p-1 rounded-lg">
                          {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                        </button>
                        <button onClick={() => setEditing({ ...q, options: [...q.options] })} aria-label="Sửa câu hỏi" className="text-muted-foreground hover:text-primary p-1 rounded-lg" title="Sửa">
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button onClick={() => handleDelete(q)} aria-label="Xóa câu hỏi" className="text-muted-foreground hover:text-destructive p-1 rounded-lg" title="Xóa">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5 mt-2">
                      <Badge variant="secondary" className={`text-xs rounded-lg ${subjectColors[q.subject] ?? ""}`}>{q.subject}</Badge>
                      <Badge variant="secondary" className={`text-xs rounded-lg ${difficultyColors[q.difficulty] ?? ""}`}>{q.difficulty}</Badge>
                      <Badge variant="outline" className="text-xs rounded-lg">{q.topic}</Badge>
                      {acc !== null && (
                        <Badge variant="secondary" className={`text-xs rounded-lg ${acc >= 80 ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" : acc >= 60 ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" : "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400"}`}>
                          Đúng {acc}%
                        </Badge>
                      )}
                    </div>

                    {isExpanded && (
                      <div className="mt-3 space-y-2">
                        {q.options.map((opt, i) => (
                          <div key={i} className={`flex items-center gap-2 rounded-xl p-2.5 text-sm ${i === q.correctAnswer ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300" : "bg-muted"}`}>
                            <span className="font-bold">{String.fromCharCode(65 + i)}.</span> {opt}
                            {i === q.correctAnswer && <span className="ml-auto text-xs font-semibold">Đúng</span>}
                          </div>
                        ))}
                        {q.explanation && (
                          <p className="text-xs text-muted-foreground mt-2 italic">{q.explanation}</p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="surface-card text-center py-14 text-muted-foreground space-y-3">
          <Filter className="h-10 w-10 mx-auto opacity-30" aria-hidden="true" />
          <p className="font-semibold text-foreground">
            {allQuestions.length === 0 ? "Kho câu hỏi đang trống" : "Không tìm thấy câu hỏi nào"}
          </p>
          <p className="text-sm">
            {allQuestions.length === 0 ? "Bắt đầu bằng cách Import file JSON theo chủ đề hoặc thêm câu hỏi thủ công." : "Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm."}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {allQuestions.length === 0 ? (
              <Button size="sm" className="rounded-xl" onClick={() => setImportOpen(true)}>
                <Upload className="mr-2 h-4 w-4" />Import JSON
              </Button>
            ) : (
              <Button variant="outline" size="sm" className="rounded-xl" onClick={() => { setSearchTerm(""); setFilterSubject("all"); setFilterTopic("all"); setFilterDiff("all"); setFilterTab("all"); }}>
                <RotateCcw className="mr-2 h-4 w-4" />Xóa bộ lọc
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <Button variant="outline" size="sm" className="rounded-xl" disabled={page === 1} onClick={() => setPage(page - 1)}>Trước</Button>
          <span className="flex items-center text-sm text-muted-foreground px-3">{page} / {totalPages}</span>
          <Button variant="outline" size="sm" className="rounded-xl" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Sau</Button>
        </div>
      )}

      {/* Import JSON Modal */}
      <Dialog open={importOpen} onOpenChange={(o) => { setImportOpen(o); if (!o) setPreview(null); }}>
        <DialogContent className="max-w-lg rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileJson className="h-5 w-5 text-primary" />
              Import câu hỏi JSON theo chủ đề
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Môn mặc định</Label>
                <Input list="import-subject-list" placeholder="VD: Toán" value={importSubject} onChange={(e) => setImportSubject(e.target.value)} />
                <datalist id="import-subject-list">
                  {subjects.map((s) => <option key={s} value={s} />)}
                </datalist>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Chủ đề / Bài</Label>
                <Input placeholder="VD: Bài 1" value={importTopic} onChange={(e) => setImportTopic(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Độ khó mặc định</Label>
                <Select value={importDiff} onValueChange={setImportDiff}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Dễ">Dễ</SelectItem>
                    <SelectItem value="Trung bình">Trung bình</SelectItem>
                    <SelectItem value="Khó">Khó</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center justify-center rounded-xl gradient-primary px-4 py-2 text-sm font-semibold text-white hover:opacity-95">
                <Upload className="mr-2 h-4 w-4" />Chọn file .json
                <input type="file" accept=".json,application/json" className="hidden" onChange={handleFileChange} />
              </label>
              <span className="text-xs text-muted-foreground">
                <code className="rounded bg-muted px-1 py-0.5">correctAnswer</code>: 0=A, 1=B, 2=C, 3=D
              </span>
            </div>

            <div className="rounded-xl border border-border/80 bg-muted/40 p-3 space-y-2">
              <p className="text-xs font-semibold text-foreground">Tải file mẫu import chuẩn:</p>
              <div className="grid grid-cols-1 gap-1.5">
                {SAMPLE_TEMPLATES.map((t) => (
                  <a
                    key={t.file}
                    href={t.href}
                    download={t.file}
                    className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs transition-colors hover:border-primary/40 hover:bg-accent/50"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground">{t.label}</p>
                      <p className="text-muted-foreground truncate">{t.desc}</p>
                    </div>
                    <Download className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>

            {preview && (
              <div className="rounded-xl border border-border bg-muted/40 p-3 space-y-2 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium truncate">{preview.fileName}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 text-xs font-medium">
                      <CheckCircle2 className="h-3.5 w-3.5" />{preview.validCount} hợp lệ
                    </span>
                    {preview.errors.length > 0 && (
                      <span className="inline-flex items-center gap-1 text-destructive text-xs font-medium">
                        <AlertCircle className="h-3.5 w-3.5" />{preview.errors.length} lỗi
                      </span>
                    )}
                  </div>
                </div>
                {preview.errors.length > 0 && (
                  <ul className="text-xs text-destructive space-y-1 max-h-24 overflow-auto">
                    {preview.errors.slice(0, 10).map((err, i) => <li key={i}>• {err}</li>)}
                  </ul>
                )}
                {preview.validCount > 0 && (
                  <div className="text-xs text-muted-foreground pt-1 border-t border-border/60">
                    Xem trước câu đầu: <span className="text-foreground font-medium">{preview.rawList.find((_, i) => !validatePreviewItem(preview.rawList[i], i + 1))?.text}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" className="rounded-xl" onClick={() => setImportOpen(false)}>Hủy</Button>
            <Button className="rounded-xl" onClick={handleConfirmImport} disabled={importing || !preview || preview.validCount === 0}>
              {importing ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Đang nhập...</> : `Lưu ${preview?.validCount ?? 0} câu`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Question Modal */}
      <Dialog open={!!editing} onOpenChange={(o) => { if (!o) setEditing(null); }}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl">
          <DialogHeader>
            <DialogTitle>Sửa câu hỏi</DialogTitle>
          </DialogHeader>
          {editing && (
            <div className="space-y-3">
              <div className="space-y-1">
                <Label>Nội dung câu hỏi</Label>
                <Textarea value={editing.text} onChange={(e) => setEditing({ ...editing, text: e.target.value })} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {editing.options.map((opt, i) => (
                  <div key={i} className="space-y-1">
                    <Label className="text-xs">Đáp án {String.fromCharCode(65 + i)}</Label>
                    <Input
                      value={opt}
                      onChange={(e) => {
                        const next = [...editing.options];
                        next[i] = e.target.value;
                        setEditing({ ...editing, options: next });
                      }}
                    />
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="space-y-1">
                  <Label className="text-xs">Đúng</Label>
                  <Select value={String(editing.correctAnswer)} onValueChange={(v) => setEditing({ ...editing, correctAnswer: Number(v) })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {editing.options.map((_, i) => <SelectItem key={i} value={String(i)}>{String.fromCharCode(65 + i)}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Môn</Label>
                  <Input value={editing.subject} onChange={(e) => setEditing({ ...editing, subject: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Chủ đề</Label>
                  <Input value={editing.topic} onChange={(e) => setEditing({ ...editing, topic: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Độ khó</Label>
                  <Select value={editing.difficulty} onValueChange={(v) => setEditing({ ...editing, difficulty: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Dễ">Dễ</SelectItem>
                      <SelectItem value="Trung bình">Trung bình</SelectItem>
                      <SelectItem value="Khó">Khó</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1">
                <Label>Giải thích</Label>
                <Textarea value={editing.explanation || ""} onChange={(e) => setEditing({ ...editing, explanation: e.target.value })} />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" className="rounded-xl" onClick={() => setEditing(null)}>Hủy</Button>
            <Button className="rounded-xl" onClick={handleSaveEdit} disabled={editSaving}>
              {editSaving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Đang lưu...</> : "Lưu thay đổi"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
