import { Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { LogOut, Home } from "lucide-react";
import enamLogo from "@/assets/enam-logo.jpg";
import { useAuth } from "@/hooks/useAuth";

const Header = () => {
  const location = useLocation();
  const { signOut, isAdmin, isProfessor } = useAuth(false);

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

          <nav className="flex gap-2 items-center">
            {isAdmin && (
              <>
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
                  to="/responsaveis"
                  className={cn(
                    "px-4 py-2 rounded-lg font-medium transition-colors",
                    location.pathname === "/responsaveis"
                      ? "bg-secondary text-secondary-foreground shadow-md"
                      : "text-primary-foreground/80 hover:bg-primary-foreground/10 hover:text-primary-foreground"
                  )}
                >
                  Responsáveis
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
                <Link
                  to="/financeiro/eventos"
                  className={cn(
                    "px-4 py-2 rounded-lg font-medium transition-colors",
                    location.pathname.startsWith("/financeiro/eventos")
                      ? "bg-secondary text-secondary-foreground shadow-md"
                      : "text-primary-foreground/80 hover:bg-primary-foreground/10 hover:text-primary-foreground"
                  )}
                >
                  Eventos
                </Link>
              </>
            )}
            {isProfessor && (
              <>
                <Link
                  to="/professor/home"
                  className={cn(
                    "px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2",
                    location.pathname === "/professor/home"
                      ? "bg-secondary text-secondary-foreground shadow-md"
                      : "text-primary-foreground/80 hover:bg-primary-foreground/10 hover:text-primary-foreground"
                  )}
                >
                  <Home className="w-4 h-4" />
                  Home
                </Link>
                <Link
                  to="/professor/presenca"
                  className={cn(
                    "px-4 py-2 rounded-lg font-medium transition-colors",
                    location.pathname === "/professor/presenca"
                      ? "bg-secondary text-secondary-foreground shadow-md"
                      : "text-primary-foreground/80 hover:bg-primary-foreground/10 hover:text-primary-foreground"
                  )}
                >
                  Presença
                </Link>
              </>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={signOut}
              className="ml-2 text-primary-foreground/80 hover:bg-primary-foreground/10 hover:text-primary-foreground"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Sair
            </Button>
          </nav>
        </div>
      </div>
    </header>
  );
};

export default Header;