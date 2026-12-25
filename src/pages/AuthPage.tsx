import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import {
  Flame, Mail, Lock, User, Eye, EyeOff, AlertCircle, Loader2,
  Brain, Trophy, FileJson, ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";

const highlights = [
  { icon: Brain, title: "Lặp lại ngắt quãng SM-2", desc: "Tự động nhắc ôn đúng lúc trước khi quên." },
  { icon: Flame, title: "EXP, Level & Streak", desc: "Giữ nhịp học mỗi ngày với huy hiệu & mục tiêu." },
  { icon: FileJson, title: "Import JSON theo chủ đề", desc: "Nạp nhanh hàng trăm câu hỏi trong 1 giây." },
  { icon: ShieldCheck, title: "Thi thử & chấm điểm", desc: "Phân tích chi tiết điểm mạnh, điểm yếu từng môn." },
];

export default function AuthPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  if (user) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="min-h-screen gradient-hero bg-background flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-5xl grid lg:grid-cols-2 gap-8 items-center">
        {/* Brand Showcase (Desktop) */}
        <div className="hidden lg:flex flex-col space-y-8 pr-6">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl gradient-primary shadow-[0_10px_24px_-6px_rgba(124,58,237,0.6)]">
              <Flame className="h-6 w-6 text-white" aria-hidden="true" />
            </div>
            <span className="text-3xl font-extrabold tracking-tight text-foreground">
              Brain<span className="text-primary">Streak</span>
            </span>
          </div>

          <div className="space-y-3">
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-foreground">
              Học ít hơn, <span className="text-gradient">nhớ lâu hơn</span> mỗi ngày.
            </h1>
            <p className="text-base text-muted-foreground leading-relaxed max-w-md">
              Xây dựng chuỗi ngày học liên tiếp, làm đề thi thử và theo dõi chính xác những câu bạn cần ôn lại bằng thuật toán SM-2.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            {highlights.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="surface-card p-4 space-y-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                  </div>
                  <h2 className="text-sm font-bold text-foreground">{item.title}</h2>
                  <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Auth Card */}
        <div className="surface-card w-full max-w-md mx-auto p-6 sm:p-8 space-y-6 animate-fade-in">
          <div className="text-center space-y-2 lg:text-left">
            <div className="lg:hidden mx-auto flex h-12 w-12 items-center justify-center rounded-2xl gradient-primary shadow-md mb-3">
              <Flame className="h-6 w-6 text-white" aria-hidden="true" />
            </div>
            <h2 className="text-2xl font-extrabold tracking-tight text-foreground">Chào mừng trở lại</h2>
            <p className="text-sm text-muted-foreground">
              Đăng nhập hoặc tạo tài khoản để tiếp tục chuỗi học của bạn.
            </p>
          </div>

          <Tabs defaultValue="login">
            <TabsList className="w-full grid grid-cols-2 rounded-xl bg-muted p-1 h-11">
              <TabsTrigger value="login" className="rounded-lg font-semibold data-[state=active]:bg-card data-[state=active]:shadow-sm">
                Đăng nhập
              </TabsTrigger>
              <TabsTrigger value="register" className="rounded-lg font-semibold data-[state=active]:bg-card data-[state=active]:shadow-sm">
                Đăng ký
              </TabsTrigger>
            </TabsList>
            <TabsContent value="login">
              <LoginForm onSuccess={() => navigate("/")} />
            </TabsContent>
            <TabsContent value="register">
              <RegisterForm onSuccess={() => navigate("/")} />
            </TabsContent>
          </Tabs>

          <div className="flex items-center justify-center gap-2 pt-2 text-xs text-muted-foreground border-t border-border/70">
            <Trophy className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
            <span>Dữ liệu được lưu tự động và bảo mật</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function ErrorBox({ msg }: { msg: string }) {
  return (
    <div role="alert" className="flex items-center gap-2 rounded-xl bg-destructive/10 border border-destructive/25 px-3.5 py-2.5 text-sm text-destructive">
      <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{msg}</span>
    </div>
  );
}

function LoginForm({ onSuccess }: { onSuccess: () => void }) {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!email || !password) { setError("Vui lòng điền đầy đủ thông tin"); return; }
    setLoading(true);
    const result = await login(email, password);
    setLoading(false);
    if (result.ok) onSuccess();
    else setError(result.error ?? "Đăng nhập thất bại");
  };

  return (
    <form className="space-y-4 mt-5" onSubmit={handleSubmit}>
      {error && <ErrorBox msg={error} />}
      <div className="space-y-1.5">
        <Label htmlFor="login-email">Email</Label>
        <div className="relative">
          <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <Input
            id="login-email"
            type="email"
            placeholder="email@example.com"
            className="pl-10 h-11 rounded-xl"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="login-password">Mật khẩu</Label>
        <div className="relative">
          <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <Input
            id="login-password"
            type={showPw ? "text" : "password"}
            placeholder="••••••••"
            className="pl-10 pr-10 h-11 rounded-xl"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
          <button
            type="button"
            aria-label={showPw ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
            onClick={() => setShowPw(!showPw)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>
      <Button className="w-full h-11 rounded-xl font-semibold gradient-primary text-white border-0 shadow-[0_6px_18px_-4px_rgba(124,58,237,0.5)] hover:opacity-95" type="submit" disabled={loading}>
        {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Đang đăng nhập...</> : "Đăng nhập"}
      </Button>
    </form>
  );
}

function RegisterForm({ onSuccess }: { onSuccess: () => void }) {
  const { register } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password !== confirm) { setError("Mật khẩu xác nhận không khớp"); return; }
    setLoading(true);
    const result = await register(name, email, password);
    setLoading(false);
    if (result.ok) onSuccess();
    else setError(result.error ?? "Đăng ký thất bại");
  };

  return (
    <form className="space-y-3.5 mt-5" onSubmit={handleSubmit}>
      {error && <ErrorBox msg={error} />}
      <div className="space-y-1.5">
        <Label htmlFor="reg-name">Họ tên</Label>
        <div className="relative">
          <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <Input id="reg-name" placeholder="Nguyễn Văn An" className="pl-10 h-11 rounded-xl" value={name}
            onChange={(e) => setName(e.target.value)} autoComplete="name" />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="reg-email">Email</Label>
        <div className="relative">
          <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <Input id="reg-email" type="email" placeholder="email@example.com" className="pl-10 h-11 rounded-xl" value={email}
            onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="reg-password">Mật khẩu <span className="text-muted-foreground text-xs font-normal">(tối thiểu 6 ký tự)</span></Label>
        <div className="relative">
          <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <Input id="reg-password" type={showPw ? "text" : "password"} placeholder="••••••••" className="pl-10 pr-10 h-11 rounded-xl"
            value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
          <button
            type="button"
            aria-label={showPw ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
            onClick={() => setShowPw(!showPw)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="reg-confirm">Xác nhận mật khẩu</Label>
        <div className="relative">
          <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <Input id="reg-confirm" type={showPw ? "text" : "password"} placeholder="••••••••" className="pl-10 h-11 rounded-xl"
            value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
        </div>
      </div>
      <Button className="w-full h-11 rounded-xl font-semibold gradient-primary text-white border-0 shadow-[0_6px_18px_-4px_rgba(124,58,237,0.5)] hover:opacity-95" type="submit" disabled={loading}>
        {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Đang tạo tài khoản...</> : "Tạo tài khoản"}
      </Button>
    </form>
  );
}
