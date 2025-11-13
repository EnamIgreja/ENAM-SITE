import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import Pagamentos from "./pages/Pagamentos";
import LivroCaixa from "./pages/LivroCaixa";
import Login from "./pages/Login";
import ProfessorPresenca from "./pages/ProfessorPresenca";
import ProfessorHome from "./pages/ProfessorHome";
import FinanceiroEventos from "./pages/FinanceiroEventos";
import FinanceiroEventoDetalhes from "./pages/FinanceiroEventoDetalhes";
import Responsaveis from "./pages/Responsaveis";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<Index />} />
          <Route path="/pagamentos" element={<Pagamentos />} />
          <Route path="/livro-caixa" element={<LivroCaixa />} />
          <Route path="/responsaveis" element={<Responsaveis />} />
          <Route path="/financeiro/eventos" element={<FinanceiroEventos />} />
          <Route path="/financeiro/eventos/:eventoId" element={<FinanceiroEventoDetalhes />} />
          <Route path="/professor/home" element={<ProfessorHome />} />
          <Route path="/professor/presenca" element={<ProfessorPresenca />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
