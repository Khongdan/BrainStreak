import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { Shield, Users, BookOpen, FileText, Activity, Trash2, Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { apiGetAdminOverview, apiDeleteAdminUser, type AdminOverview } from "@/lib/api";

export default function AdminPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (user?.role !== "admin") return;
    apiGetAdminOverview()
      .then(setData)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Không thể tải dữ liệu"))
      .finally(() => setLoading(false));
  }, [user?.role]);

  if (user?.role !== "admin") {
    return <Navigate to="/" replace />;
  }

  const handleDeleteUser = async (id: number, name: string) => {
    if (!window.confirm(`Xóa người dùng "${name}" và toàn bộ dữ liệu liên quan?`)) return;
    try {
      await apiDeleteAdminUser(id);
      setData((prev) =>
        prev
          ? {
              stats: { ...prev.stats, users: prev.stats.users - 1 },
              users: prev.users.filter((u) => u.id !== id),
            }
          : prev
      );
      toast({ title: "Đã xóa người dùng", description: name });
    } catch (err: unknown) {
      toast({
        variant: "destructive",
        title: "Không thể xóa",
        description: err instanceof Error ? err.message : "Lỗi server",
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Card className="surface-card">
          <CardContent className="p-6 text-sm text-destructive">{error || "Không có dữ liệu"}</CardContent>
        </Card>
      </div>
    );
  }

  const statCards = [
    { label: "Người dùng", value: data.stats.users, icon: Users },
    { label: "Câu hỏi tùy chỉnh", value: data.stats.questions, icon: BookOpen },
    { label: "Đề thi đã tạo", value: data.stats.exams, icon: FileText },
    { label: "Lượt làm bài", value: data.stats.attempts, icon: Activity },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 animate-fade-in">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Shield className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">Quản trị hệ thống</h1>
          <p className="text-sm text-muted-foreground">Tổng quan tài khoản và dữ liệu toàn hệ thống BrainStreak.</p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((s) => (
          <Card key={s.label} className="surface-card card-hover">
            <CardContent className="p-4 sm:p-5 flex items-center gap-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <s.icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-2xl font-extrabold text-foreground">{s.value}</p>
                <p className="text-xs text-muted-foreground">{s.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="surface-card">
        <CardContent className="p-4 sm:p-6 space-y-4">
          <h2 className="text-lg font-bold text-foreground">Danh sách tài khoản</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-muted-foreground">
                  <th className="py-2 pr-4 font-medium">Người dùng</th>
                  <th className="py-2 pr-4 font-medium">Vai trò</th>
                  <th className="py-2 pr-4 font-medium">Level / Streak</th>
                  <th className="py-2 pr-4 font-medium">Câu hỏi</th>
                  <th className="py-2 pr-4 font-medium">Lượt thi</th>
                  <th className="py-2 text-right font-medium">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {data.users.map((u) => (
                  <tr key={u.id} className="border-b border-border/60 last:border-0">
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2.5">
                        <div
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white text-xs font-bold"
                          style={{ backgroundColor: u.avatarColor }}
                        >
                          {u.name.split(" ").slice(-2).map((w) => w[0]).join("").toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-foreground truncate">{u.name}</p>
                          <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 pr-4">
                      <Badge variant={u.role === "admin" ? "default" : "secondary"}>
                        {u.role === "admin" ? "Admin" : "User"}
                      </Badge>
                    </td>
                    <td className="py-3 pr-4 text-muted-foreground">
                      Lv.{u.level} · {u.streak} ngày
                    </td>
                    <td className="py-3 pr-4 text-muted-foreground">{u.questionCount}</td>
                    <td className="py-3 pr-4 text-muted-foreground">{u.attemptCount}</td>
                    <td className="py-3 text-right">
                      {u.role !== "admin" ? (
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Xóa ${u.name}`}
                          className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg"
                          onClick={() => handleDeleteUser(u.id, u.name)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
