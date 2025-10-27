import { GraduationCap } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";

const Header = () => {
  const location = useLocation();

  return (
    <header className="border-b bg-gradient-to-r from-primary to-primary">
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
                  ? "bg-indigo-600 text-white shadow-md"
                  : "text-white/80 hover:bg-indigo-700 hover:text-white"
              )}
            >
              Alunos
            </Link>
            <Link
              to="/pagamentos"
              className={cn(
                "px-4 py-2 rounded-lg font-medium transition-colors",
                location.pathname === "/pagamentos"
                  ? "bg-indigo-600 text-white shadow-md"
                  : "text-white/80 hover:bg-indigo-700 hover:text-white"
              )}
            >
              Pagamentos
            </Link>
            <Link
              to="/livro-caixa"
              className={cn(
                "px-4 py-2 rounded-lg font-medium transition-colors",
                location.pathname === "/livro-caixa"
                  ? "bg-indigo-600 text-white shadow-md"
                  : "text-white/80 hover:bg-indigo-700 hover:text-white"
              )}
            >
              Livro Caixa
            </Link>
          </nav>
        </div>
      </div>
    </header>
  );
};

export default Header;