import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle, DollarSign, Users, Calendar } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export default function DashboardStats() {
  const [stats, setStats] = useState({
    totalInadimplentes: 0,
    valorTotal: 0,
    pagamentosVencidos: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    setLoading(true);
    
    const hoje = new Date().toISOString().split('T')[0];
    
    // Buscar pagamentos vencidos (data_vencimento < hoje e status = pendente)
    const { data: pagamentosVencidos, error } = await supabase
      .from("pagamentos")
      .select(`
        id,
        valor,
        aluno_id,
        alunos!inner(nome_aluno)
      `)
      .eq("status", "pendente")
      .lt("data_vencimento", hoje)
      .not("data_vencimento", "is", null);

    if (!error && pagamentosVencidos) {
      // Contar alunos únicos inadimplentes
      const alunosInadimplentes = new Set(pagamentosVencidos.map(p => p.aluno_id));
      
      // Somar valores
      const valorTotal = pagamentosVencidos.reduce((sum, p) => sum + Number(p.valor), 0);

      setStats({
        totalInadimplentes: alunosInadimplentes.size,
        valorTotal,
        pagamentosVencidos: pagamentosVencidos.length,
      });
    }
    
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-3 mb-8">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="animate-pulse">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="h-4 bg-muted rounded w-24"></div>
            </CardHeader>
            <CardContent>
              <div className="h-8 bg-muted rounded w-16"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-3 mb-8">
      <Card className="border-l-4 border-l-destructive bg-destructive/5">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Alunos Inadimplentes</CardTitle>
          <AlertCircle className="h-4 w-4 text-destructive" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-destructive">
            {stats.totalInadimplentes}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            alunos com pagamentos vencidos
          </p>
        </CardContent>
      </Card>

      <Card className="border-l-4 border-l-amber-500 bg-amber-50 dark:bg-amber-950/20">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Valor em Atraso</CardTitle>
          <DollarSign className="h-4 w-4 text-amber-600 dark:text-amber-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-amber-700 dark:text-amber-400">
            R$ {stats.valorTotal.toFixed(2)}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            total de mensalidades atrasadas
          </p>
        </CardContent>
      </Card>

      <Card className="border-l-4 border-l-primary">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Pagamentos Vencidos</CardTitle>
          <Calendar className="h-4 w-4 text-primary" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {stats.pagamentosVencidos}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            mensalidades em atraso
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
