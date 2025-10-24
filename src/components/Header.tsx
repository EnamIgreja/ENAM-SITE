import { GraduationCap } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";

const Header = () => {
  const location = useLocation();

  return (
    <header className="border-b bg-gradient-to-r from-primary to-primary-glow">
      <div className="container mx-auto px-4 py-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-lg backdrop-blur-sm">
              <GraduationCap className="h-8 w-8 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-primary-foreground">ENAM</h1>
              <p className="text-sm text-primary-foreground/80">Escola Nazarena de Arte de Mossoró</p>
            </div>
          </div>

          <nav className="flex gap-2">
            <Link
              to="/"
              className={cn(
                "px-4 py-2 rounded-lg font-medium transition-colors",
                location.pathname === "/"
                  ? "bg-white/20 text-primary-foreground"
                  : "text-primary-foreground/80 hover:bg-white/10"
              )}
            >
              Alunos
            </Link>
            <Link
              to="/pagamentos"
              className={cn(
                "px-4 py-2 rounded-lg font-medium transition-colors",
                location.pathname === "/pagamentos"
                  ? "bg-white/20 text-primary-foreground"
                  : "text-primary-foreground/80 hover:bg-white/10"
              )}
            >
              Pagamentos
            </Link>
          </nav>
        </div>
      </div>
    </header>
  );
};

export default Header;