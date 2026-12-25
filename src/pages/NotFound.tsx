import { Link, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Flame, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="min-h-screen gradient-hero bg-background flex items-center justify-center px-4">
      <div className="surface-card max-w-md w-full p-8 text-center space-y-5 animate-fade-in">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl gradient-primary text-white shadow-md">
          <Flame className="h-7 w-7" aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <h1 className="text-5xl font-extrabold text-primary">404</h1>
          <p className="text-lg font-bold text-foreground">Không tìm thấy trang này</p>
          <p className="text-sm text-muted-foreground">
            Đường dẫn <code className="rounded bg-muted px-1.5 py-0.5 text-xs">{location.pathname}</code> không tồn tại hoặc đã bị di chuyển.
          </p>
        </div>
        <Button asChild className="rounded-xl gradient-primary text-white border-0 font-semibold">
          <Link to="/">
            <Home className="mr-2 h-4 w-4" />
            Về trang chủ
          </Link>
        </Button>
      </div>
    </div>
  );
};

export default NotFound;
