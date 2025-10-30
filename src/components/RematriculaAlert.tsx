import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { format, addMonths, isBefore, isEqual } from "date-fns";

interface AlunoRematricula {
  id: string;
  nome_aluno: string;
  data_contrato: string;
  data_vencimento: Date;
  turma_nome: string;
}

interface RematriculaAlertProps {
  onEditAluno: (alunoId: string) => void;
}

export default function RematriculaAlert({ onEditAluno }: RematriculaAlertProps) {
  const [alunosParaRematricula, setAlunosParaRematricula] = useState<AlunoRematricula[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAlunosParaRematricula();

    // Configurar atualização em tempo real
    const channel = supabase
      .channel('rematricula-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'alunos'
        },
        () => {
          fetchAlunosParaRematricula();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchAlunosParaRematricula = async () => {
    setLoading(true);
    
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    
    // Buscar alunos com data_contrato preenchida e ativos
    const { data: alunos, error } = await supabase
      .from("alunos")
      .select(`
        id,
        nome_aluno,
        data_contrato,
        turma:turmas(nome)
      `)
      .not("data_contrato", "is", null)
      .eq("is_active", true);

    if (!error && alunos) {
      // Filtrar alunos cujo contrato venceu (6 meses ou mais desde data_contrato)
      const alunosVencidos = alunos
        .map(aluno => {
          const dataContrato = new Date(aluno.data_contrato);
          const dataVencimento = addMonths(dataContrato, 6);
          dataVencimento.setHours(0, 0, 0, 0);
          
          return {
            id: aluno.id,
            nome_aluno: aluno.nome_aluno,
            data_contrato: aluno.data_contrato,
            data_vencimento: dataVencimento,
            turma_nome: aluno.turma?.nome || "Sem turma",
          };
        })
        .filter(aluno => {
          // Contrato vencido se data_vencimento <= hoje
          return isBefore(aluno.data_vencimento, hoje) || isEqual(aluno.data_vencimento, hoje);
        })
        .sort((a, b) => a.data_vencimento.getTime() - b.data_vencimento.getTime());

      setAlunosParaRematricula(alunosVencidos);
    }
    
    setLoading(false);
  };

  if (loading) {
    return (
      <Card className="border-l-4 border-l-amber-500 bg-amber-50 dark:bg-amber-950/20">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Alunos para Rematrícula</CardTitle>
          <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-500" />
        </CardHeader>
        <CardContent>
          <p className="text-xs text-muted-foreground">Carregando...</p>
        </CardContent>
      </Card>
    );
  }

  if (alunosParaRematricula.length === 0) {
    return null;
  }

  return (
    <Card className="border-l-4 border-l-amber-500 bg-amber-50 dark:bg-amber-950/20">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-500" />
            <CardTitle className="text-lg">Alunos para Rematrícula</CardTitle>
          </div>
          <span className="text-2xl font-bold text-amber-700 dark:text-amber-400">
            {alunosParaRematricula.length}
          </span>
        </div>
        <p className="text-xs text-muted-foreground mt-1">
          Contratos vencidos há 6 meses ou mais
        </p>
      </CardHeader>
      <CardContent>
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {alunosParaRematricula.map((aluno) => (
            <div
              key={aluno.id}
              className="flex items-center justify-between p-3 rounded-lg bg-background/50 hover:bg-background transition-colors"
            >
              <div className="flex-1">
                <button
                  onClick={() => onEditAluno(aluno.id)}
                  className="text-left hover:underline font-medium text-foreground"
                >
                  {aluno.nome_aluno}
                </button>
                <p className="text-xs text-muted-foreground">
                  Turma: {aluno.turma_nome}
                </p>
                <p className="text-xs text-amber-600 dark:text-amber-500 font-medium">
                  Vencimento: {format(aluno.data_vencimento, "dd/MM/yyyy")}
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => onEditAluno(aluno.id)}
                className="ml-2"
              >
                Rematricular
              </Button>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
