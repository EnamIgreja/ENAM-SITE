import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import Header from "@/components/Header";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus, Loader2, Trash2, TrendingUp, PieChart, ChevronLeft, ChevronRight } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { PieChart as RechartsPie, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend, Tooltip } from "recharts";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { format } from "date-fns";

interface Aluno {
  id: string;
  nome_aluno: string;
  nome_responsavel: string | null;
  maior_de_idade: boolean;
  turma_id: string;
  turmas: {
    nome: string;
    modalidade: string;
  };
}

interface LivroCaixaEntry {
  id: string;
  tipo_movimento: string;
  valor: number;
  data_movimento: string;
  descricao: string;
  categoria: string;
  pagador: string;
  mes_caixa: number;
  ano_caixa: number;
  created_at: string;
  pagamentos?: {
    aluno_id: string;
    mes_referencia: string;
    alunos: {
      nome_aluno: string;
      turmas: {
        nome: string;
      };
    };
  };
}

const meses = [
  { num: 1, nome: "Janeiro" },
  { num: 2, nome: "Fevereiro" },
  { num: 3, nome: "Março" },
  { num: 4, nome: "Abril" },
  { num: 5, nome: "Maio" },
  { num: 6, nome: "Junho" },
  { num: 7, nome: "Julho" },
  { num: 8, nome: "Agosto" },
  { num: 9, nome: "Setembro" },
  { num: 10, nome: "Outubro" },
  { num: 11, nome: "Novembro" },
  { num: 12, nome: "Dezembro" },
];

const categorias = [
  "Mensalidade",
  "Fardamento",
  "Mensalidade e Matrícula",
  "Ofertas",
  "Espetáculo",
  "Outros"
];

// Mapeamento fixo de cores por categoria
const getCategoriaColor = (categoria: string): string => {
  const colorMap: Record<string, string> = {
    "Mensalidade": "#0088FE",
    "Fardamento": "#00C49F",
    "Mensalidade e Matrícula": "#FFBB28",
    "Ofertas": "#FF8042",
    "Espetáculo": "#8884D8",
    "Outros": "#82CA9D"
  };
  return colorMap[categoria] || "#999999";
};

const LivroCaixa = () => {
  const { loading: authLoading } = useAuth();
  const { toast } = useToast();
  const [alunos, setAlunos] = useState<Aluno[]>([]);
  const [entries, setEntries] = useState<LivroCaixaEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [saldoTotalGeral, setSaldoTotalGeral] = useState(0);
  const [movimentacoesPorCategoria, setMovimentacoesPorCategoria] = useState<{ categoria: string; valor: number }[]>([]);
  const [movimentacoesPorCategoriaTotal, setMovimentacoesPorCategoriaTotal] = useState<{ categoria: string; valor: number }[]>([]);
  const [historico12Meses, setHistorico12Meses] = useState<{ mes: string; entradas: number; saidas: number }[]>([]);
  
  // Filtros
  const currentDate = new Date();
  const [selectedMes, setSelectedMes] = useState(currentDate.getMonth() + 1);
  const [selectedAno, setSelectedAno] = useState(currentDate.getFullYear());
  
  // Form
  const [showForm, setShowForm] = useState(false);
  const [tipoMovimento, setTipoMovimento] = useState<"ENTRADA" | "SAIDA">("ENTRADA");
  const [nomePagador, setNomePagador] = useState("");
  const [alunoId, setAlunoId] = useState("");
  const [formaPagamento, setFormaPagamento] = useState("");
  const [categoria, setCategoria] = useState("Mensalidade");
  const [valorCalculado, setValorCalculado] = useState<number | null>(null);
  const [valorManual, setValorManual] = useState("");
  const [descricaoManual, setDescricaoManual] = useState("");
  const [dataMovimento, setDataMovimento] = useState<Date | undefined>(new Date(selectedAno, selectedMes - 1, 1));
  const [entryToDelete, setEntryToDelete] = useState<string | null>(null);

  // Atualizar data padrão quando mudar o mês/ano
  useEffect(() => {
    setDataMovimento(new Date(selectedAno, selectedMes - 1, 1));
  }, [selectedMes, selectedAno]);

  useEffect(() => {
    fetchAlunos();
    fetchSaldoGeral();
    fetchHistorico12Meses();
    fetchMovimentacoesPorCategoriaTotal();
  }, []);

  useEffect(() => {
    fetchEntries();
    fetchMovimentacoesPorCategoria();
  }, [selectedMes, selectedAno]);

  const fetchAlunos = async () => {
    const { data, error } = await supabase
      .from("alunos")
      .select(`
        id,
        nome_aluno,
        nome_responsavel,
        maior_de_idade,
        turma_id,
        turmas (
          nome,
          modalidade
        )
      `)
      .order("nome_aluno");

    if (error) {
      toast({
        title: "Erro ao carregar alunos",
        description: error.message,
        variant: "destructive",
      });
      return;
    }

    setAlunos(data || []);
  };

  const fetchSaldoGeral = async () => {
    const { data, error } = await supabase
      .from("caixa")
      .select("tipo_movimento, valor");

    if (error) {
      console.error("Erro ao buscar saldo geral:", error);
      return;
    }

    const entradas = (data || [])
      .filter(entry => entry.tipo_movimento === "ENTRADA")
      .reduce((acc, entry) => acc + Number(entry.valor), 0);
    
    const saidas = (data || [])
      .filter(entry => entry.tipo_movimento === "SAIDA")
      .reduce((acc, entry) => acc + Number(entry.valor), 0);

    setSaldoTotalGeral(entradas - saidas);
  };

  const fetchMovimentacoesPorCategoria = async () => {
    const { data, error } = await supabase
      .from("caixa")
      .select("categoria, valor, tipo_movimento")
      .eq("mes_caixa", selectedMes)
      .eq("ano_caixa", selectedAno);

    if (error) {
      console.error("Erro ao buscar movimentações por categoria:", error);
      return;
    }

    const categoriaMap = new Map<string, number>();
    (data || []).forEach(entry => {
      const categoria = entry.categoria || "Outros";
      const valorAtual = categoriaMap.get(categoria) || 0;
      // Subtrair valores de SAIDA e somar valores de ENTRADA
      const valorAjustado = entry.tipo_movimento === "ENTRADA" 
        ? valorAtual + Number(entry.valor)
        : valorAtual - Number(entry.valor);
      categoriaMap.set(categoria, valorAjustado);
    });

    const resultado = Array.from(categoriaMap.entries()).map(([categoria, valor]) => ({
      categoria,
      valor
    }));

    setMovimentacoesPorCategoria(resultado);
  };

  const fetchMovimentacoesPorCategoriaTotal = async () => {
    const { data, error } = await supabase
      .from("caixa")
      .select("categoria, valor, tipo_movimento");

    if (error) {
      console.error("Erro ao buscar movimentações totais por categoria:", error);
      return;
    }

    const categoriaMap = new Map<string, number>();
    (data || []).forEach(entry => {
      const categoria = entry.categoria || "Outros";
      const valorAtual = categoriaMap.get(categoria) || 0;
      // Subtrair valores de SAIDA e somar valores de ENTRADA
      const valorAjustado = entry.tipo_movimento === "ENTRADA" 
        ? valorAtual + Number(entry.valor)
        : valorAtual - Number(entry.valor);
      categoriaMap.set(categoria, valorAjustado);
    });

    const resultado = Array.from(categoriaMap.entries()).map(([categoria, valor]) => ({
      categoria,
      valor
    }));

    setMovimentacoesPorCategoriaTotal(resultado);
  };

  const fetchHistorico12Meses = async () => {
    const mesesHistorico: { mes: string; entradas: number; saidas: number }[] = [];
    const dataAtual = new Date();
    
    for (let i = 11; i >= 0; i--) {
      const data = new Date(dataAtual.getFullYear(), dataAtual.getMonth() - i, 1);
      const mes = data.getMonth() + 1;
      const ano = data.getFullYear();
      const mesNome = meses.find(m => m.num === mes)?.nome.substring(0, 3) || "";
      
      const { data: caixaData } = await supabase
        .from("caixa")
        .select("tipo_movimento, valor")
        .eq("mes_caixa", mes)
        .eq("ano_caixa", ano);

      const entradas = (caixaData || [])
        .filter(entry => entry.tipo_movimento === "ENTRADA")
        .reduce((acc, entry) => acc + Number(entry.valor), 0);
      
      const saidas = (caixaData || [])
        .filter(entry => entry.tipo_movimento === "SAIDA")
        .reduce((acc, entry) => acc + Number(entry.valor), 0);

      mesesHistorico.push({
        mes: `${mesNome}/${ano.toString().substring(2)}`,
        entradas,
        saidas
      });
    }

    setHistorico12Meses(mesesHistorico);
  };

  const calcularValor = (modalidade: string): number => {
    switch (modalidade) {
      case "Dança":
        return 100.00;
      case "Taekwondo":
        return 80.00;
      case "Canto":
        return 100.00;
      default:
        return 100.00;
    }
  };

  const handleAlunoChange = (alunoIdSelecionado: string) => {
    setAlunoId(alunoIdSelecionado);
    const alunoSelecionado = alunos.find((a) => a.id === alunoIdSelecionado);
    if (alunoSelecionado) {
      const valorBase = calcularValor(alunoSelecionado.turmas.modalidade);
      // Se a categoria for "Mensalidade e Matrícula", adiciona R$ 20
      const valorFinal = categoria === "Mensalidade e Matrícula" ? valorBase + 20 : valorBase;
      setValorCalculado(valorFinal);
      
      // Definir nome do pagador automaticamente
      if (alunoSelecionado.maior_de_idade) {
        setNomePagador(alunoSelecionado.nome_aluno);
      } else {
        setNomePagador(alunoSelecionado.nome_responsavel || "");
      }
    } else {
      setValorCalculado(null);
      setNomePagador("");
    }
  };

  // Ajusta o valor quando a categoria mudar
  useEffect(() => {
    if (alunoId && valorCalculado !== null) {
      const alunoSelecionado = alunos.find((a) => a.id === alunoId);
      if (alunoSelecionado) {
        const valorBase = calcularValor(alunoSelecionado.turmas.modalidade);
        // Se a categoria for "Mensalidade e Matrícula", adiciona R$ 20
        const valorFinal = categoria === "Mensalidade e Matrícula" ? valorBase + 20 : valorBase;
        setValorCalculado(valorFinal);
      }
    }
  }, [categoria, alunoId, alunos]);

  const fetchEntries = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("caixa")
      .select(`
        id,
        tipo_movimento,
        valor,
        data_movimento,
        descricao,
        categoria,
        pagador,
        mes_caixa,
        ano_caixa,
        created_at,
        pagamentos (
          aluno_id,
          mes_referencia,
          alunos (
            nome_aluno,
            turmas (
              nome
            )
          )
        )
      `)
      .eq("mes_caixa", selectedMes)
      .eq("ano_caixa", selectedAno)
      .order("created_at", { ascending: false });

    if (error) {
      toast({
        title: "Erro ao carregar movimentações",
        description: error.message,
        variant: "destructive",
      });
    } else {
      setEntries(data || []);
    }
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!dataMovimento) {
      toast({
        title: "Selecione uma data",
        variant: "destructive",
      });
      return;
    }

    const dataFormatada = format(dataMovimento, 'yyyy-MM-dd');
    
    if (tipoMovimento === "SAIDA") {
      if (!descricaoManual || !valorManual) {
        toast({
          title: "Preencha todos os campos",
          variant: "destructive",
        });
        return;
      }

      const { error } = await supabase.from("caixa").insert({
        tipo_movimento: "SAIDA",
        valor: parseFloat(valorManual),
        data_movimento: dataFormatada,
        descricao: descricaoManual,
        categoria: categoria,
        pagador: nomePagador || "N/A",
        mes_caixa: selectedMes,
        ano_caixa: selectedAno,
      });

      setSubmitting(false);

      if (error) {
        toast({
          title: "Erro ao adicionar saída",
          description: error.message,
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Saída adicionada com sucesso",
      });

      setNomePagador("");
      setValorManual("");
      setDescricaoManual("");
      setCategoria("Mensalidade");
      setDataMovimento(new Date(selectedAno, selectedMes - 1, 1));
      setShowForm(false);
      fetchEntries();
      fetchSaldoGeral();
      return;
    }
    
    if (!nomePagador || !alunoId || !formaPagamento || valorCalculado === null) {
      toast({
        title: "Preencha todos os campos",
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);

    // Criar registro de pagamento primeiro (se não existir)
    const mesFormatado = `${selectedAno}-${String(selectedMes).padStart(2, "0")}-01`;
    
    const { data: pagamentoExistente } = await supabase
      .from("pagamentos")
      .select("id")
      .eq("aluno_id", alunoId)
      .eq("mes_referencia", mesFormatado)
      .single();

    let pagamentoId = pagamentoExistente?.id;

    if (!pagamentoId) {
      // Para "Mensalidade e Matrícula", salvar apenas o valor da mensalidade na tabela pagamentos
      const valorPagamento = categoria === "Mensalidade e Matrícula" ? valorCalculado - 20 : valorCalculado;
      
      const { data: novoPagamento, error: pagamentoError } = await supabase
        .from("pagamentos")
        .insert({
          aluno_id: alunoId,
          mes_referencia: mesFormatado,
          status: formaPagamento === "Pix" ? "pago_pix" : "pago_boleto",
          valor: valorPagamento,
          valor_pago: valorPagamento,
          data_pagamento: dataFormatada,
        })
        .select("id")
        .single();

      if (pagamentoError) {
        toast({
          title: "Erro ao criar pagamento",
          description: pagamentoError.message,
          variant: "destructive",
        });
        return;
      }

      pagamentoId = novoPagamento.id;
    }

    // Inserir no livro caixa (tabela caixa)
    const { error } = await supabase.from("caixa").insert({
      tipo_movimento: "ENTRADA",
      valor: valorCalculado,
      data_movimento: dataFormatada,
      descricao: `Mensalidade de ${mesNome} - Manual`,
      categoria: categoria,
      pagador: nomePagador,
      mes_caixa: selectedMes,
      ano_caixa: selectedAno,
      pagamento_id: pagamentoId,
    });

    setSubmitting(false);

    if (error) {
      toast({
        title: "Erro ao adicionar entrada",
        description: error.message,
        variant: "destructive",
      });
      return;
    }

    toast({
      title: "Entrada adicionada com sucesso",
    });

    // Reset form
    setNomePagador("");
    setAlunoId("");
    setFormaPagamento("");
    setCategoria("Mensalidade");
    setValorCalculado(null);
    setDataMovimento(new Date(selectedAno, selectedMes - 1, 1));
    setShowForm(false);

    // Reload entries
    fetchEntries();
    fetchSaldoGeral();
    fetchMovimentacoesPorCategoria();
    fetchMovimentacoesPorCategoriaTotal();
    fetchHistorico12Meses();
  };

  const handleDeleteEntry = async () => {
    if (!entryToDelete) return;

    const { error } = await supabase
      .from("caixa")
      .delete()
      .eq("id", entryToDelete);

    if (error) {
      toast({
        title: "Erro ao remover entrada",
        description: error.message,
        variant: "destructive",
      });
      return;
    }

    toast({
      title: "Entrada removida com sucesso",
    });

    setEntryToDelete(null);
    fetchEntries();
    fetchSaldoGeral();
    fetchMovimentacoesPorCategoria();
    fetchMovimentacoesPorCategoriaTotal();
    fetchHistorico12Meses();
  };

  const mesNome = meses.find((m) => m.num === selectedMes)?.nome || "";

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Livro Caixa</h1>
            <p className="text-muted-foreground mt-1">
              Registro de entradas de pagamentos
            </p>
          </div>
          <Button onClick={() => setShowForm(!showForm)}>
            <Plus className="h-4 w-4 mr-2" />
            {showForm ? "Cancelar" : "Adicionar Entrada"}
          </Button>
        </div>

        {/* Formulário */}
        {showForm && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Nova Movimentação - {mesNome}/{selectedAno}</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="tipo">Tipo de Movimentação</Label>
                    <Select value={tipoMovimento} onValueChange={(value: "ENTRADA" | "SAIDA") => {
                      setTipoMovimento(value);
                      setAlunoId("");
                      setNomePagador("");
                      setValorCalculado(null);
                      setValorManual("");
                      setDescricaoManual("");
                    }}>
                      <SelectTrigger id="tipo">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-background">
                        <SelectItem value="ENTRADA">Entrada</SelectItem>
                        <SelectItem value="SAIDA">Saída</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="categoria">Categoria</Label>
                    <Select value={categoria} onValueChange={setCategoria}>
                      <SelectTrigger id="categoria">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-background">
                        {categorias.map((cat) => (
                          <SelectItem key={cat} value={cat}>
                            {cat}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="data-movimento">Data da Operação</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          id="data-movimento"
                          variant="outline"
                          className={cn(
                            "w-full justify-start text-left font-normal",
                            !dataMovimento && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {dataMovimento ? format(dataMovimento, "dd/MM/yyyy") : <span>Selecione a data</span>}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={dataMovimento}
                          onSelect={setDataMovimento}
                          disabled={(date) => {
                            const mesAtual = selectedMes;
                            const anoAtual = selectedAno;
                            return date.getMonth() + 1 !== mesAtual || date.getFullYear() !== anoAtual;
                          }}
                          defaultMonth={new Date(selectedAno, selectedMes - 1)}
                          initialFocus
                          className={cn("p-3 pointer-events-auto")}
                        />
                      </PopoverContent>
                    </Popover>
                    <p className="text-xs text-muted-foreground mt-1">
                      Data restrita a {mesNome}/{selectedAno}
                    </p>
                  </div>

                  {tipoMovimento === "ENTRADA" ? (
                    <>
                      <div>
                        <Label htmlFor="aluno">Aluno(a)</Label>
                    <Select value={alunoId} onValueChange={handleAlunoChange}>
                      <SelectTrigger id="aluno">
                        <SelectValue placeholder="Selecione o aluno primeiro" />
                      </SelectTrigger>
                      <SelectContent className="bg-background">
                        {alunos.map((aluno) => (
                          <SelectItem key={aluno.id} value={aluno.id}>
                            {aluno.nome_aluno}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground mt-1">
                      Selecione o aluno para preencher automaticamente o pagador
                    </p>
                  </div>

                  <div>
                    <Label htmlFor="nome-pagador">Nome do Pagador</Label>
                    <Input
                      id="nome-pagador"
                      value={nomePagador}
                      onChange={(e) => setNomePagador(e.target.value)}
                      placeholder="Será preenchido automaticamente"
                      required
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Você pode editar se outra pessoa estiver pagando
                    </p>
                  </div>

                  <div>
                    <Label htmlFor="forma-pagamento">Forma de Pagamento</Label>
                    <Select value={formaPagamento} onValueChange={setFormaPagamento}>
                      <SelectTrigger id="forma-pagamento">
                        <SelectValue placeholder="Selecione a forma" />
                      </SelectTrigger>
                      <SelectContent className="bg-background">
                        <SelectItem value="Pix">Pix</SelectItem>
                        <SelectItem value="Boleto">Boleto</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="valor">Valor</Label>
                    <Input
                      id="valor"
                      value={valorCalculado !== null ? `R$ ${valorCalculado.toFixed(2)}` : ""}
                      readOnly
                      placeholder="Selecione um aluno"
                      className="bg-muted"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Valor calculado automaticamente pela modalidade
                    </p>
                  </div>
                    </>
                  ) : (
                    <>
                      <div>
                        <Label htmlFor="descricao-saida">Descrição</Label>
                        <Input
                          id="descricao-saida"
                          value={descricaoManual}
                          onChange={(e) => setDescricaoManual(e.target.value)}
                          placeholder="Ex: Aluguel, Materiais, etc"
                          required
                        />
                      </div>

                      <div>
                        <Label htmlFor="valor-saida">Valor</Label>
                        <Input
                          id="valor-saida"
                          type="number"
                          step="0.01"
                          value={valorManual}
                          onChange={(e) => setValorManual(e.target.value)}
                          placeholder="0.00"
                          required
                        />
                      </div>

                      <div>
                        <Label htmlFor="pagador-saida">Beneficiário (Opcional)</Label>
                        <Input
                          id="pagador-saida"
                          value={nomePagador}
                          onChange={(e) => setNomePagador(e.target.value)}
                          placeholder="Para quem foi pago"
                        />
                      </div>
                    </>
                  )}
                </div>

                <Button type="submit" disabled={submitting}>
                  {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  Adicionar Entrada
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Filtros */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Filtrar por Mês</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4">
              <div className="flex-1">
                <Label htmlFor="mes-filtro">Mês</Label>
                <Select
                  value={selectedMes.toString()}
                  onValueChange={(value) => setSelectedMes(parseInt(value))}
                >
                  <SelectTrigger id="mes-filtro">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-background">
                    {meses.map((mes) => (
                      <SelectItem key={mes.num} value={mes.num.toString()}>
                        {mes.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex-1">
                <Label htmlFor="ano-filtro">Ano</Label>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => setSelectedAno(selectedAno - 1)}
                    disabled={selectedAno <= 2020}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <div className="flex-1 text-center font-semibold text-lg">
                    {selectedAno}
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => setSelectedAno(selectedAno + 1)}
                    disabled={selectedAno >= 2030}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Saldo Total Geral */}
        <Card className="mb-6 bg-gradient-to-r from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900 border-blue-200 dark:border-blue-800">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">
                  💰 Saldo Total Geral (Todos os Meses)
                </p>
                <p className="text-5xl font-bold text-blue-600 dark:text-blue-400">
                  R$ {saldoTotalGeral.toFixed(2)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm text-muted-foreground">Todas as entradas</p>
                <p className="text-xl font-semibold text-foreground">
                  desde o início
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Saldo Total Mensal */}
        <Card className="mb-6 bg-gradient-to-r from-emerald-50 to-emerald-100 dark:from-emerald-950 dark:to-emerald-900 border-emerald-200 dark:border-emerald-800">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">
                  📅 Saldo do Mês - {mesNome}/{selectedAno}
                </p>
                <p className="text-4xl font-bold text-emerald-600 dark:text-emerald-400">
                  R$ {(entries.filter(e => e.tipo_movimento === "ENTRADA").reduce((acc, entry) => acc + Number(entry.valor), 0) - entries.filter(e => e.tipo_movimento === "SAIDA").reduce((acc, entry) => acc + Number(entry.valor), 0)).toFixed(2)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm text-muted-foreground">Total de Entradas</p>
                <p className="text-2xl font-semibold text-foreground">
                  {entries.length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Dashboard de Análise Financeira */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Análise Financeira
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="categorias" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="categorias">
                  <PieChart className="h-4 w-4 mr-2" />
                  Por Categoria
                </TabsTrigger>
                <TabsTrigger value="historico">
                  <TrendingUp className="h-4 w-4 mr-2" />
                  Histórico 12 Meses
                </TabsTrigger>
              </TabsList>

              <TabsContent value="categorias" className="mt-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Gráfico do Mês */}
                  <div className="flex flex-col items-center">
                    <h3 className="text-lg font-semibold mb-4">
                      Movimentações por Categoria - {mesNome}/{selectedAno}
                    </h3>
                    {movimentacoesPorCategoria.length === 0 ? (
                      <div className="text-center py-12 text-muted-foreground">
                        Nenhuma movimentação registrada para este mês
                      </div>
                    ) : (
                      <>
                        <ResponsiveContainer width="100%" height={350}>
                          <RechartsPie>
                            <Pie
                              data={movimentacoesPorCategoria}
                              cx="50%"
                              cy="50%"
                              labelLine={false}
                              label={({ categoria, valor }) => `${categoria}: R$ ${valor.toFixed(2)}`}
                              outerRadius={100}
                              innerRadius={50}
                              fill="#8884d8"
                              dataKey="valor"
                            >
                              {movimentacoesPorCategoria.map((entry) => {
                                return <Cell key={`cell-${entry.categoria}`} fill={getCategoriaColor(entry.categoria)} />;
                              })}
                            </Pie>
                            <Tooltip 
                              content={({ active, payload }) => {
                                if (active && payload && payload.length) {
                                  const data = payload[0];
                                  const total = movimentacoesPorCategoria.reduce((acc, item) => acc + item.valor, 0);
                                  const percentual = ((Number(data.value) / total) * 100).toFixed(1);
                                  return (
                                    <div className="bg-background border border-border rounded-lg shadow-lg p-3">
                                      <p className="font-semibold">{data.payload.categoria}</p>
                                      <p className="text-sm">R$ {Number(data.value).toFixed(2)}</p>
                                      <p className="text-xs text-muted-foreground">{percentual}% do total</p>
                                    </div>
                                  );
                                }
                                return null;
                              }}
                            />
                          </RechartsPie>
                        </ResponsiveContainer>
                        <div className="mt-4 grid grid-cols-1 gap-2 w-full">
                          {movimentacoesPorCategoria.map((item) => {
                            const total = movimentacoesPorCategoria.reduce((acc, cat) => acc + cat.valor, 0);
                            const percentual = ((item.valor / total) * 100).toFixed(1);
                            return (
                              <div key={item.categoria} className="flex items-center gap-2">
                                <div 
                                  className="w-4 h-4 rounded-full" 
                                  style={{ backgroundColor: getCategoriaColor(item.categoria) }}
                                />
                                <div className="flex-1">
                                  <p className="text-sm font-medium">{item.categoria}</p>
                                  <p className="text-xs text-muted-foreground">
                                    R$ {item.valor.toFixed(2)} ({percentual}%)
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </>
                    )}
                  </div>

                  {/* Gráfico Total Acumulado */}
                  <div className="flex flex-col items-center">
                    <h3 className="text-lg font-semibold mb-4">
                      Total Acumulado por Categoria
                    </h3>
                    {movimentacoesPorCategoriaTotal.length === 0 ? (
                      <div className="text-center py-12 text-muted-foreground">
                        Nenhuma movimentação registrada
                      </div>
                    ) : (
                      <>
                        <ResponsiveContainer width="100%" height={350}>
                          <RechartsPie>
                            <Pie
                              data={movimentacoesPorCategoriaTotal}
                              cx="50%"
                              cy="50%"
                              labelLine={false}
                              label={({ categoria, valor }) => `${categoria}: R$ ${valor.toFixed(2)}`}
                              outerRadius={100}
                              innerRadius={50}
                              fill="#8884d8"
                              dataKey="valor"
                            >
                              {movimentacoesPorCategoriaTotal.map((entry) => {
                                return <Cell key={`cell-total-${entry.categoria}`} fill={getCategoriaColor(entry.categoria)} />;
                              })}
                            </Pie>
                            <Tooltip 
                              content={({ active, payload }) => {
                                if (active && payload && payload.length) {
                                  const data = payload[0];
                                  const total = movimentacoesPorCategoriaTotal.reduce((acc, item) => acc + item.valor, 0);
                                  const percentual = ((Number(data.value) / total) * 100).toFixed(1);
                                  return (
                                    <div className="bg-background border border-border rounded-lg shadow-lg p-3">
                                      <p className="font-semibold">{data.payload.categoria}</p>
                                      <p className="text-sm">R$ {Number(data.value).toFixed(2)}</p>
                                      <p className="text-xs text-muted-foreground">{percentual}% do total</p>
                                    </div>
                                  );
                                }
                                return null;
                              }}
                            />
                          </RechartsPie>
                        </ResponsiveContainer>
                        <div className="mt-4 grid grid-cols-1 gap-2 w-full">
                          {movimentacoesPorCategoriaTotal.map((item) => {
                            const total = movimentacoesPorCategoriaTotal.reduce((acc, cat) => acc + cat.valor, 0);
                            const percentual = ((item.valor / total) * 100).toFixed(1);
                            return (
                              <div key={item.categoria} className="flex items-center gap-2">
                                <div 
                                  className="w-4 h-4 rounded-full" 
                                  style={{ backgroundColor: getCategoriaColor(item.categoria) }}
                                />
                                <div className="flex-1">
                                  <p className="text-sm font-medium">{item.categoria}</p>
                                  <p className="text-xs text-muted-foreground">
                                    R$ {item.valor.toFixed(2)} ({percentual}%)
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="historico" className="mt-6">
                <div className="flex flex-col items-center">
                  <h3 className="text-lg font-semibold mb-2">
                    Histórico de Entradas vs Saídas - Últimos 12 Meses
                  </h3>
                  <ResponsiveContainer width="100%" height={400}>
                    <BarChart data={historico12Meses}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis 
                        dataKey="mes" 
                        tick={{ fontSize: 12 }}
                        angle={-45}
                        textAnchor="end"
                        height={80}
                      />
                      <YAxis 
                        tick={{ fontSize: 12 }}
                        tickFormatter={(value) => `R$ ${value}`}
                      />
                      <Tooltip 
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            return (
                              <div className="bg-background border border-border rounded-lg shadow-lg p-3">
                                <p className="font-semibold mb-2">{payload[0].payload.mes}</p>
                                <p className="text-sm text-green-600">
                                  Entradas: R$ {Number(payload[0].value).toFixed(2)}
                                </p>
                                <p className="text-sm text-red-600">
                                  Saídas: R$ {Number(payload[1].value).toFixed(2)}
                                </p>
                                <p className="text-sm font-semibold mt-1">
                                  Saldo: R$ {(Number(payload[0].value) - Number(payload[1].value)).toFixed(2)}
                                </p>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Legend />
                      <Bar dataKey="entradas" fill="#10b981" name="Entradas" />
                      <Bar dataKey="saidas" fill="#ef4444" name="Saídas" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Tabela de Entradas */}
        <Card>
          <CardHeader>
            <CardTitle>
              Movimentações de {mesNome}/{selectedAno}
              <span className="ml-2 text-sm font-normal text-muted-foreground">
                ({entries.length} {entries.length === 1 ? "movimentação" : "movimentações"})
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : entries.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                Nenhuma movimentação registrada para este mês
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Data</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Categoria</TableHead>
                      <TableHead>Pagador</TableHead>
                      <TableHead>Aluno(a)</TableHead>
                      <TableHead>Turma</TableHead>
                      <TableHead>Valor</TableHead>
                      <TableHead className="w-[80px]">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {entries.map((entry) => {
                      const alunoNome = entry.pagamentos?.alunos?.nome_aluno || "-";
                      const turmaNome = entry.pagamentos?.alunos?.turmas?.nome || "-";
                      const isEntrada = entry.tipo_movimento === "ENTRADA";
                      
                      return (
                        <TableRow key={entry.id}>
                          <TableCell className="whitespace-nowrap">
                            {entry.data_movimento.split('-').reverse().join('/')}
                          </TableCell>
                          <TableCell>
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${isEntrada ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                              {entry.tipo_movimento}
                            </span>
                          </TableCell>
                          <TableCell>
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                              {entry.categoria}
                            </span>
                          </TableCell>
                          <TableCell>{entry.pagador || "-"}</TableCell>
                          <TableCell>{alunoNome}</TableCell>
                          <TableCell>{turmaNome}</TableCell>
                          <TableCell className={`font-semibold ${isEntrada ? 'text-green-600' : 'text-red-600'}`}>
                            {isEntrada ? '+' : '-'} R$ {Number(entry.valor).toFixed(2)}
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setEntryToDelete(entry.id)}
                              className="h-8 w-8 text-destructive hover:text-destructive"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        <AlertDialog open={!!entryToDelete} onOpenChange={() => setEntryToDelete(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Confirmar Exclusão</AlertDialogTitle>
              <AlertDialogDescription>
                Tem certeza que deseja remover esta entrada do livro caixa? Esta ação não pode ser desfeita.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction onClick={handleDeleteEntry} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                Remover
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </main>
    </div>
  );
};

export default LivroCaixa;