import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ChevronDown, Flame, Menu, X, LogOut, Sun, Moon, Trophy, Shield,
  Home, BookOpen, FileText, BarChart3,
} from "lucide-react";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/hooks/useAuth";
import { apiGetProgress, type UserProgress } from "@/lib/api";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const navLinks = [
  { to: "/", label: "Trang chủ", icon: Home },
  { to: "/ngan-hang-cau-hoi", label: "Ngân hàng", icon: BookOpen },
  { to: "/thi-thu", label: "Thi thử", icon: FileText },
  { to: "/thong-ke", label: "Thống kê", icon: BarChart3 },
];

export function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [progress, setProgress] = useState<Pick<UserProgress, "level" | "streak">>({ level: 1, streak: 0 });

  useEffect(() => {
    if (!user) return;
    let active = true;
    apiGetProgress()
      .then((p) => { if (active) setProgress(p); })
      .catch(() => {});
    return () => { active = false; };
  }, [user, location.pathname]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate("/dang-nhap", { replace: true });
  };

  const initials = user?.name
    ? user.name.split(" ").slice(-2).map((w) => w[0]).join("").toUpperCase()
    : "?";

  const allLinks = user?.role === "admin"
    ? [...navLinks, { to: "/admin", label: "Quản trị", icon: Shield }]
    : navLinks;

  return (
    <header className="fixed top-0 left-0 right-0 z-50 border-b border-border/80 bg-card/85 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8 gap-3">
        {/* Brand */}
        <div className="flex items-center gap-2.5">
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden h-9 w-9 rounded-xl"
            aria-label={mobileOpen ? "Đóng menu" : "Mở menu"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((o) => !o)}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl gradient-primary shadow-[0_6px_16px_-4px_rgba(124,58,237,0.55)] transition-transform duration-200 group-hover:scale-105">
              <Flame className="h-5 w-5 text-white" aria-hidden="true" />
            </div>
            <span className="text-lg font-extrabold tracking-tight text-foreground hidden sm:inline">
              Brain<span className="text-primary">Streak</span>
            </span>
          </Link>
        </div>

        {/* Desktop Nav */}
        <nav aria-label="Điều hướng chính" className="hidden md:flex items-center gap-1 rounded-2xl bg-muted/70 p-1 border border-border/60">
          {allLinks.map((link) => {
            const active = location.pathname === link.to;
            const Icon = link.icon;
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                  active
                    ? "bg-card text-primary shadow-sm ring-1 ring-border/80"
                    : "text-muted-foreground hover:text-foreground hover:bg-card/50"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right actions */}
        <div className="flex items-center gap-2">
          {user && (
            <Link
              to="/thong-ke"
              className="hidden sm:flex items-center gap-2 rounded-full border border-border/80 bg-muted/70 px-3 py-1.5 text-xs font-semibold transition-colors hover:border-primary/40 hover:bg-accent"
            >
              <span className="inline-flex items-center gap-1 text-primary">
                <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                Lv.{progress.level}
              </span>
              <span className="h-3 w-px bg-border" aria-hidden="true" />
              <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                {progress.streak}
              </span>
            </Link>
          )}

          {/* Theme toggle */}
          <button
            type="button"
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            aria-label={theme === "light" ? "Chuyển sang chế độ tối" : "Chuyển sang chế độ sáng"}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-border/80 bg-card text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
          >
            {theme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>

          {/* User dropdown */}
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="flex items-center gap-2 rounded-xl px-2 h-9 hover:bg-accent">
                  <div
                    className="flex h-8 w-8 items-center justify-center rounded-xl text-white text-xs font-bold shadow-sm"
                    style={{ backgroundColor: user.avatarColor }}
                  >
                    {initials}
                  </div>
                  <span className="hidden lg:inline text-sm font-semibold max-w-[120px] truncate">{user.name}</span>
                  <ChevronDown className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 rounded-2xl p-1.5">
                <div className="px-3 py-2.5 border-b border-border mb-1">
                  <p className="text-sm font-semibold text-foreground truncate">{user.name}</p>
                  <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                </div>
                <DropdownMenuItem asChild className="rounded-xl cursor-pointer">
                  <Link to="/thong-ke">
                    <Trophy className="mr-2 h-4 w-4 text-primary" />
                    Level {progress.level} · {progress.streak} ngày streak
                  </Link>
                </DropdownMenuItem>
                {user.role === "admin" && (
                  <DropdownMenuItem asChild className="rounded-xl cursor-pointer">
                    <Link to="/admin">
                      <Shield className="mr-2 h-4 w-4 text-primary" />
                      Quản trị hệ thống
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="rounded-xl cursor-pointer text-destructive focus:text-destructive focus:bg-destructive/10"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Đăng xuất
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button size="sm" asChild className="rounded-xl">
              <Link to="/dang-nhap">Đăng nhập</Link>
            </Button>
          )}
        </div>
      </div>

      {/* Mobile Nav Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Menu di động"
          className="md:hidden border-t border-border bg-card/95 backdrop-blur-xl px-4 py-3 space-y-1 animate-fade-in"
        >
          {allLinks.map((link) => {
            const active = location.pathname === link.to;
            const Icon = link.icon;
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {link.label}
              </Link>
            );
          })}
        </nav>
      )}
    </header>
  );
}
