import { useState, useEffect, useMemo } from "react";
import {
  Search, Trash2, Plus, Filter, RotateCcw, ChevronDown, ChevronUp,
  Brain, Loader2, Upload, Download, Pencil, FileJson, AlertCircle, CheckCircle2,
  FolderOpen, List, Play, FilePlus2, Layers,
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
  apiGetQuestions, apiDeleteQuestion, apiDeleteQuestionTopic, apiUpdateQuestion,
  apiBulkSaveQuestions, apiExportQuestions, apiGetQuestionStats, apiGetDueForReview,
  apiSaveExam,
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

interface TopicDeck {
  key: string;
  subject: string;
  topic: string;
  questions: StoredQuestion[];
  dueCount: number;
  avgAccuracy: number | null;
  primaryDifficulty: string;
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
  const [viewMode, setViewMode] = useState<"topics" | "list">("topics");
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
  const [autoCreateExam, setAutoCreateExam] = useState(true);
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

  const dueIds = useMemo(
    () => apiGetDueForReview(allQuestions.map((q) => q.id), qStats),
    [allQuestions, qStats]
  );
  const dueSet = useMemo(() => new Set(dueIds), [dueIds]);

  const filtered = allQuestions.filter((q) => {
    const searchOk =
      !searchTerm ||
      q.text.toLowerCase().includes(searchTerm.toLowerCase()) ||
      q.topic.toLowerCase().includes(searchTerm.toLowerCase()) ||
      q.subject.toLowerCase().includes(searchTerm.toLowerCase());
    const subOk = filterSubject === "all" || q.subject === filterSubject;
    const topicOk = filterTopic === "all" || q.topic === filterTopic;
    const diffOk = filterDiff === "all" || q.difficulty === filterDiff;
    const stat = qStats[q.id];
    let tabOk = true;
    if (filterTab === "unseen") tabOk = !stat || stat.attempts === 0;
    if (filterTab === "weak") tabOk = !!stat && stat.attempts > 0 && (stat.correct / stat.attempts) < 0.6;
    if (filterTab === "mastered") tabOk = !!stat && stat.attempts >= 2 && (stat.correct / stat.attempts) >= 0.8;
    if (filterTab === "due") tabOk = dueSet.has(q.id);
    return searchOk && subOk && topicOk && diffOk && tabOk;
  });

  // Group filtered questions into Topic Decks
  const topicDecks: TopicDeck[] = useMemo(() => {
    const map = new Map<string, StoredQuestion[]>();
    filtered.forEach((q) => {
      const key = `${q.subject}::${q.topic}`;
      const list = map.get(key) ?? [];
      list.push(q);
      map.set(key, list);
    });
    return Array.from(map.entries())
      .map(([key, qs]) => {
        const [subject, topic] = key.split("::");
        const dueCount = qs.filter((q) => dueSet.has(q.id)).length;
        let totalAttempts = 0;
        let totalCorrect = 0;
        const diffCount = new Map<string, number>();
        qs.forEach((q) => {
          diffCount.set(q.difficulty, (diffCount.get(q.difficulty) ?? 0) + 1);
          const s = qStats[q.id];
          if (s) {
            totalAttempts += s.attempts;
            totalCorrect += s.correct;
          }
        });
        const primaryDifficulty = Array.from(diffCount.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "Trung bình";
        return {
          key,
          subject,
          topic,
          questions: qs,
          dueCount,
          avgAccuracy: totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : null,
          primaryDifficulty,
        };
      })
      .sort((a, b) => b.questions.length - a.questions.length || a.topic.localeCompare(b.topic, "vi"));
  }, [filtered, dueSet, qStats]);

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const toggleSelect = (id: number) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  };

  const handleSelectAllFiltered = () => {
    const allFilteredIds = filtered.map((q) => q.id);
    const allSelected = allFilteredIds.length > 0 && allFilteredIds.every((id) => selected.includes(id));
    if (allSelected) {
      const fSet = new Set(allFilteredIds);
      setSelected((prev) => prev.filter((id) => !fSet.has(id)));
    } else {
      setSelected((prev) => Array.from(new Set([...prev, ...allFilteredIds])));
    }
  };

  const handleDelete = async (q: StoredQuestion) => {
    if (!window.confirm("Bạn chắc chắn muốn xóa câu hỏi này?")) return;
    await apiDeleteQuestion(q.id);
    setCustomQuestions((prev) => prev.filter((item) => item.id !== q.id));
    setSelected((prev) => prev.filter((id) => id !== q.id));
    toast({ title: "Đã xóa câu hỏi" });
  };

  const handleDeleteTopic = async (deck: TopicDeck) => {
    if (!window.confirm(`Xóa toàn bộ ${deck.questions.length} câu hỏi thuộc chủ đề "${deck.topic}" (${deck.subject})?`)) return;
    try {
      await apiDeleteQuestionTopic(deck.subject, deck.topic);
      const removedIds = new Set(deck.questions.map((q) => q.id));
      setCustomQuestions((prev) => prev.filter((q) => !removedIds.has(q.id)));
      setSelected((prev) => prev.filter((id) => !removedIds.has(id)));
      toast({ title: "Đã xóa bộ câu hỏi", description: `${deck.topic} (${deck.questions.length} câu)` });
    } catch (err: unknown) {
      toast({ variant: "destructive", title: "Xóa thất bại", description: err instanceof Error ? err.message : "Lỗi server" });
    }
  };

  const handleCreateExamFromDeck = async (deck: TopicDeck) => {
    try {
      const exam = await apiSaveExam({
        title: `${deck.subject} - ${deck.topic}`,
        subject: deck.subject,
        difficulty: deck.primaryDifficulty,
        questionCount: deck.questions.length,
        duration: Math.max(10, Math.min(180, deck.questions.length)),
        mode: "practice",
        questionIds: deck.questions.map((q) => q.id),
        isCustom: true,
        year: new Date().getFullYear(),
      });
      toast({ title: "Đã tạo đề thi", description: `${exam.title} (${exam.questionCount} câu)` });
      navigate(`/lam-bai/${exam.id}`);
    } catch (err: unknown) {
      toast({ variant: "destructive", title: "Tạo đề thất bại", description: err instanceof Error ? err.message : "Lỗi server" });
    }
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

  const handleExportJSON = async (subject = filterSubject, topic = filterTopic) => {
    try {
      const payload = await apiExportQuestions(subject, topic);
      if (payload.count === 0) {
        toast({ variant: "destructive", title: "Chưa có câu hỏi để xuất" });
        return;
      }
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const slug = [subject !== "all" ? subject : "tat-ca", topic !== "all" ? topic : ""]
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
      const fallbackSubject = importSubject.trim() || preview.fileDefaults.subject || "Khác";
      const fallbackTopic = importTopic.trim() || preview.fileDefaults.topic || preview.fileName.replace(/\.json$/i, "") || "Chung";
      const fallbackDiff = importDiff || preview.fileDefaults.difficulty || "Trung bình";

      const result = await apiBulkSaveQuestions({
        subject: fallbackSubject,
        topic: fallbackTopic,
        difficulty: fallbackDiff,
        year: preview.fileDefaults.year,
        questions: preview.rawList,
      });
      setCustomQuestions((prev) => [...result.questions, ...prev]);

      if (autoCreateExam && result.questions.length > 0) {
        await apiSaveExam({
          title: `${fallbackSubject} - ${fallbackTopic}`,
          subject: fallbackSubject,
          difficulty: fallbackDiff,
          questionCount: result.questions.length,
          duration: Math.max(10, Math.min(180, result.questions.length)),
          mode: "practice",
          questionIds: result.questions.map((q) => q.id),
          isCustom: true,
          year: preview.fileDefaults.year || new Date().getFullYear(),
        });
      }

      setImportOpen(false);
      setPreview(null);
      setImportSubject("");
      setImportTopic("");
      setViewMode("topics");
      toast({
        title: `Đã import ${result.added} câu vào chủ đề "${fallbackTopic}"`,
        description: autoCreateExam
          ? "Đã tạo sẵn 1 đề thi trong mục Thi thử."
          : result.failed > 0
          ? `Bỏ qua ${result.failed} câu lỗi`
          : "Đã gom thành bộ câu hỏi theo chủ đề.",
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
          <p className="text-sm text-muted-foreground mt-1">
            Tự động gom theo từng <strong>chủ đề / bộ đề</strong> để bạn bấm làm cả bộ ngay, không cần tích từng câu.
          </p>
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
          <Button variant="outline" className="rounded-xl bg-card" onClick={() => handleExportJSON()}>
            <Download className="mr-2 h-4 w-4" />Export JSON
          </Button>
          <Button variant="outline" className="rounded-xl bg-card" onClick={() => navigate("/tao-de")}>
            <Plus className="mr-2 h-4 w-4" />Thêm câu hỏi
          </Button>
        </div>
      </div>

      {/* Filters + View Mode */}
      <div className="surface-card p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <Input
            placeholder="Tìm chủ đề, môn học hoặc nội dung câu hỏi..."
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
        <div className="flex items-center rounded-xl border border-border bg-muted p-1">
          <button
            type="button"
            onClick={() => setViewMode("topics")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
              viewMode === "topics" ? "bg-card text-primary shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Layers className="h-3.5 w-3.5" />Theo chủ đề
          </button>
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
              viewMode === "list" ? "bg-card text-primary shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <List className="h-3.5 w-3.5" />Từng câu
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={filterTab} onValueChange={(v) => { setFilterTab(v); setPage(1); }}>
          <TabsList className="rounded-xl bg-muted p-1">
            <TabsTrigger value="all" className="rounded-lg">Tất cả ({allQuestions.length})</TabsTrigger>
            <TabsTrigger value="unseen" className="rounded-lg">Chưa học</TabsTrigger>
            <TabsTrigger value="weak" className="rounded-lg">Hay sai</TabsTrigger>
            <TabsTrigger value="mastered" className="rounded-lg">Thành thục</TabsTrigger>
            <TabsTrigger value="due" className="rounded-lg">Cần ôn ({dueIds.length})</TabsTrigger>
          </TabsList>
        </Tabs>

        {viewMode === "list" && filtered.length > 0 && (
          <Button variant="outline" size="sm" className="rounded-xl" onClick={handleSelectAllFiltered}>
            {filtered.every((q) => selected.includes(q.id)) ? "Bỏ chọn tất cả" : `Chọn tất cả (${filtered.length})`}
          </Button>
        )}
      </div>

      {/* Topic Deck View (default) */}
      {viewMode === "topics" && topicDecks.length > 0 && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {topicDecks.map((deck) => (
            <div key={deck.key} className="surface-card card-hover overflow-hidden flex flex-col">
              <div className="h-1.5 w-full gradient-primary" aria-hidden="true" />
              <div className="p-5 flex flex-col flex-1 gap-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <FolderOpen className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                      <h3 className="font-bold text-foreground leading-snug line-clamp-2">{deck.topic}</h3>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant="secondary" className={`text-xs rounded-lg ${subjectColors[deck.subject] ?? ""}`}>{deck.subject}</Badge>
                      <Badge variant="outline" className="text-xs rounded-lg font-semibold">{deck.questions.length} câu</Badge>
                      {deck.dueCount > 0 && (
                        <Badge variant="secondary" className="text-xs rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
                          {deck.dueCount} cần ôn
                        </Badge>
                      )}
                      {deck.avgAccuracy !== null && (
                        <Badge variant="secondary" className={`text-xs rounded-lg ${deck.avgAccuracy >= 80 ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300" : deck.avgAccuracy >= 60 ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300" : "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300"}`}>
                          Đúng {deck.avgAccuracy}%
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => handleExportJSON(deck.subject, deck.topic)}
                      aria-label="Xuất JSON chủ đề này"
                      title="Export JSON"
                      className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-accent"
                    >
                      <Download className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteTopic(deck)}
                      aria-label="Xóa cả chủ đề"
                      title="Xóa cả bộ"
                      className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-auto space-y-2">
                  <Button
                    className="w-full rounded-xl font-semibold gradient-primary text-white border-0"
                    size="sm"
                    onClick={() => navigate(`/lam-bai/custom?subject=${encodeURIComponent(deck.subject)}&topic=${encodeURIComponent(deck.topic)}`)}
                  >
                    <Play className="mr-1.5 h-3.5 w-3.5 fill-current" />
                    Làm cả bộ ({deck.questions.length} câu)
                  </Button>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-xl text-xs"
                      onClick={() => handleCreateExamFromDeck(deck)}
                    >
                      <FilePlus2 className="mr-1.5 h-3.5 w-3.5" />Tạo đề thi
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-xl text-xs"
                      onClick={() => {
                        setFilterSubject(deck.subject);
                        setFilterTopic(deck.topic);
                        setViewMode("list");
                        setPage(1);
                      }}
                    >
                      <List className="mr-1.5 h-3.5 w-3.5" />Xem câu hỏi
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Individual Question List View */}
      {viewMode === "list" && (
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
      )}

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

      {/* Pagination (list view only) */}
      {viewMode === "list" && totalPages > 1 && (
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
                <Label className="text-xs">Chủ đề / Bộ đề</Label>
                <Input placeholder="VD: Đề thi 120 câu" value={importTopic} onChange={(e) => setImportTopic(e.target.value)} />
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

            <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer select-none">
              <Checkbox checked={autoCreateExam} onCheckedChange={(c) => setAutoCreateExam(Boolean(c))} />
              <span>Tự động tạo luôn thành 1 đề thi trong mục <strong>Thi thử</strong></span>
            </label>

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
