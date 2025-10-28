import { Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import enamLogo from "@/assets/enam-logo.jpg";

const Header = () => {
  const location = useLocation();

  return (
    <header className="border-b bg-gradient-to-br from-primary via-primary to-secondary shadow-lg">
      <div className="container mx-auto px-4 py-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img 
              src={enamLogo} 
              alt="ENAM Logo" 
              className="h-16 w-auto object-contain rounded-lg"
            />
          </div>

          <nav className="flex gap-2">
            <Link
              to="/"
              className={cn(
                "px-4 py-2 rounded-lg font-medium transition-colors",
                location.pathname === "/"
                  ? "bg-secondary text-secondary-foreground shadow-md"
                  : "text-primary-foreground/80 hover:bg-primary-foreground/10 hover:text-primary-foreground"
              )}
            >
              Alunos
            </Link>
            <Link
              to="/pagamentos"
              className={cn(
                "px-4 py-2 rounded-lg font-medium transition-colors",
                location.pathname === "/pagamentos"
                  ? "bg-secondary text-secondary-foreground shadow-md"
                  : "text-primary-foreground/80 hover:bg-primary-foreground/10 hover:text-primary-foreground"
              )}
            >
              Pagamentos
            </Link>
            <Link
              to="/livro-caixa"
              className={cn(
                "px-4 py-2 rounded-lg font-medium transition-colors",
                location.pathname === "/livro-caixa"
                  ? "bg-secondary text-secondary-foreground shadow-md"
                  : "text-primary-foreground/80 hover:bg-primary-foreground/10 hover:text-primary-foreground"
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