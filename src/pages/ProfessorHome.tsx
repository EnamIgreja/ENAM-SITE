import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import Header from "@/components/Header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { ClipboardCheck, DollarSign, AlertCircle, Calendar } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface ProfessorData {
  id: string;
  nome_completo: string;
}

interface TurmaData {
  id: string;
  nome: string;
  dias_da_semana: string[];
}

interface AlunoData {
  turma_id: string;
  bolsista: boolean;
}

interface PresencaData {
  turma_id: string;
}

const ProfessorHome = () => {
  const { loading, isProfessor, user } = useAuth(true, false);
  const navigate = useNavigate();
  const [professorData, setProfessorData] = useState<ProfessorData | null>(null);
  const [turmas, setTurmas] = useState<TurmaData[]>([]);
  const [repasse, setRepasse] = useState<number>(0);
  const [turmasHoje, setTurmasHoje] = useState<number>(0);
  const [presencasPreenchidas, setPresencasPreenchidas] = useState<boolean>(false);

  useEffect(() => {
    if (user && isProfessor) {
      fetchProfessorData();
      fetchTurmasData();
    }
  }, [user, isProfessor]);

  const fetchProfessorData = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from("professores")
      .select("id, nome_completo")
      .eq("user_id", user.id)
      .single();

    if (error) {
      console.error("Erro ao buscar dados do professor:", error);
      return;
    }

    setProfessorData(data);
  };

  const fetchTurmasData = async () => {
    if (!user) return;

    // Buscar professor
    const { data: professor } = await supabase
      .from("professores")
      .select("id")
      .eq("user_id", user.id)
      .single();

    if (!professor) return;

    // Buscar turmas do professor
    const { data: turmasData } = await supabase
      .from("turmas")
      .select("id, nome, dias_da_semana")
      .eq("professor_id", professor.id);

    if (!turmasData) return;

    setTurmas(turmasData);

    // Verificar turmas com aulas hoje
    const hoje = new Date();
    const diaSemana = hoje.getDay().toString();
    const turmasComAulaHoje = turmasData.filter((turma) =>
      turma.dias_da_semana.includes(diaSemana)
    );
    setTurmasHoje(turmasComAulaHoje.length);

    // Verificar presenças de hoje
    const dataHoje = format(hoje, "yyyy-MM-dd");
    const { data: presencasData } = await supabase
      .from("presencas")
      .select("turma_id")
      .eq("data", dataHoje)
      .in("turma_id", turmasComAulaHoje.map((t) => t.id));

    const turmasComPresenca = new Set(presencasData?.map((p: PresencaData) => p.turma_id) || []);
    setPresencasPreenchidas(turmasComPresenca.size === turmasComAulaHoje.length);

    // Calcular repasse financeiro
    await calcularRepasse(turmasData, professor.id);
  };

  const calcularRepasse = async (turmasData: TurmaData[], professorId: string) => {
    const mesAtual = new Date().getMonth() + 1;
    const anoAtual = new Date().getFullYear();

    // Buscar alunos das turmas (apenas ativos)
    const { data: alunosData } = await supabase
      .from("alunos")
      .select("id, turma_id, bolsista")
      .in("turma_id", turmasData.map((t) => t.id))
      .eq("is_active", true);

    if (!alunosData) return;

    // Buscar todos os pagamentos pendentes de cada aluno para verificar inadimplência
    const { data: pagamentosPendentes } = await supabase
      .from("pagamentos")
      .select("aluno_id, status")
      .in("aluno_id", alunosData.map((a: any) => a.id))
      .eq("status", "pendente");

    // Contar mensalidades pendentes por aluno
    const inadimplenciaPorAluno = new Map<string, number>();
    pagamentosPendentes?.forEach((pag) => {
      const count = inadimplenciaPorAluno.get(pag.aluno_id) || 0;
      inadimplenciaPorAluno.set(pag.aluno_id, count + 1);
    });

    // Buscar pagamentos do mês atual
    const primeiroDiaMes = new Date(anoAtual, mesAtual - 1, 1);
    const ultimoDiaMes = new Date(anoAtual, mesAtual, 0);

    const { data: pagamentosData } = await supabase
      .from("pagamentos")
      .select("aluno_id, valor_pago, valor_recebido, valor")
      .gte("mes_referencia", format(primeiroDiaMes, "yyyy-MM-dd"))
      .lte("mes_referencia", format(ultimoDiaMes, "yyyy-MM-dd"))
      .in("aluno_id", alunosData.map((a: any) => a.id));

    let repasseTotal = 0;

    // Calcular repasse por aluno (todos os matriculados, não apenas os que pagaram)
    alunosData.forEach((aluno: any) => {
      // Verificar inadimplência: se tem 3 ou mais pendentes, não recebe repasse
      const mensalidadesPendentes = inadimplenciaPorAluno.get(aluno.id) || 0;
      
      if (mensalidadesPendentes >= 3) {
        // Aluno inadimplente grave: não gera repasse
        return;
      }

      // Buscar o pagamento do mês atual deste aluno
      const pagamentoMes = pagamentosData?.find((p) => p.aluno_id === aluno.id);
      
      // Valor da mensalidade (usar valor do pagamento ou padrão 100)
      const valorMensalidade = pagamentoMes 
        ? Number(pagamentoMes.valor_pago || pagamentoMes.valor_recebido || pagamentoMes.valor || 100)
        : 100;

      // Calcular repasse: mensalidade - 20
      const repasseAluno = valorMensalidade - 20;
      repasseTotal += Math.max(0, repasseAluno);
    });

    setRepasse(Math.max(0, repasseTotal));
  };

  const handleMarcarPresenca = () => {
    const hoje = format(new Date(), "yyyy-MM-dd");
    navigate(`/professor/presenca?data=${hoje}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p>Carregando...</p>
      </div>
    );
  }

  if (!isProfessor) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto px-4 py-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold mb-4">Acesso Negado</h1>
            <p className="text-muted-foreground">
              Esta área é restrita para professores.
            </p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-6 max-w-4xl">
        {/* Cabeçalho de Boas-vindas */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold mb-2">
            Olá, {professorData?.nome_completo || "Professor"}!
          </h1>
          <p className="text-muted-foreground">
            {format(new Date(), "EEEE, dd 'de' MMMM", { locale: ptBR })}
          </p>
        </div>

        {/* Grid de Cards */}
        <div className="grid gap-4 md:grid-cols-2">
          {/* Card Principal - Marcar Presença */}
          <Card className="md:col-span-2 bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-2xl">
                <ClipboardCheck className="h-6 w-6" />
                Marcar Presença de HOJE
              </CardTitle>
              <CardDescription>
                Registre a presença dos alunos de suas turmas
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                onClick={handleMarcarPresenca}
                size="lg"
                className="w-full text-lg"
              >
                <Calendar className="mr-2 h-5 w-5" />
                Ir para Lista de Presença
              </Button>
            </CardContent>
          </Card>

          {/* Card de Alerta */}
          <Card className={turmasHoje > 0 && !presencasPreenchidas ? "border-amber-500/50 bg-amber-50 dark:bg-amber-950/20" : ""}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5" />
                Status de Hoje
              </CardTitle>
            </CardHeader>
            <CardContent>
              {turmasHoje === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Você não tem turmas com aulas hoje.
                </p>
              ) : presencasPreenchidas ? (
                <p className="text-sm text-green-600 dark:text-green-400">
                  ✓ Todas as presenças de hoje estão preenchidas!
                </p>
              ) : (
                <p className="text-sm text-amber-600 dark:text-amber-400">
                  ⚠️ Você tem {turmasHoje} {turmasHoje === 1 ? "turma" : "turmas"} com {turmasHoje === 1 ? "aula" : "aulas"} hoje
                </p>
              )}
            </CardContent>
          </Card>

          {/* Card de Repasse Financeiro */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="h-5 w-5" />
                Projeção de Repasse
              </CardTitle>
              <CardDescription>Mês atual</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-primary">
                R$ {repasse.toFixed(2)}
              </p>
              <p className="text-xs text-muted-foreground mt-2">
                Fórmula: Total Mensalidades - (R$ 20 × Qtd Alunos)
              </p>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default ProfessorHome;
