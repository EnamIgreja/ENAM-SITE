import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Combobox } from "@/components/ui/combobox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Plus, TrendingUp, TrendingDown, DollarSign, Pencil, Trash2, Receipt } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useAuth } from "@/hooks/useAuth";
import { EditTransactionDialog } from "@/components/EditTransactionDialog";
import { DeleteTransactionDialog } from "@/components/DeleteTransactionDialog";
import { ParticipantesEvento } from "@/components/ParticipantesEvento";

interface Evento {
  id: string;
  nome_evento: string;
  data_evento: string;
  status_evento: string;
}

interface Transacao {
  id: string;
  data_transacao: string;
  descricao: string;
  tipo_transacao: string;
  valor: number;
  observacoes: string | null;
  responsavel_id?: string;
  aluno_id?: string;
  parcela_referente?: string;
  metodo_pagamento?: string;
  alunos?: { nome_aluno: string };
  responsaveis?: { nome_completo: string };
}

interface Responsavel {
  id: string;
  nome_completo: string;
}

interface Pagador {
  id: string;
  nome: string;
  tipo: 'responsavel' | 'aluno';
  telefone: string | null;
}

interface Aluno {
  id: string;
  nome_aluno: string;
  turma_id: string | null;
  responsavel_id: string | null;
}

interface Turma {
  id: string;
  nome: string;
}

interface ParcelaEvento {
  id: string;
  numero_parcela: number;
  data_vencimento: string;
  valor_parcela: number;
  status_pagamento: string;
}

const FinanceiroEventoDetalhes = () => {
  useAuth(true, true);
  const { eventoId } = useParams<{ eventoId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [evento, setEvento] = useState<Evento | null>(null);
  const [transacoes, setTransacoes] = useState<Transacao[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Dados para os selects
  const [responsaveis, setResponsaveis] = useState<Responsavel[]>([]);
  const [pagadores, setPagadores] = useState<Pagador[]>([]);
  const [alunos, setAlunos] = useState<Aluno[]>([]);
  const [alunosFiltrados, setAlunosFiltrados] = useState<Aluno[]>([]);
  const [turmaNome, setTurmaNome] = useState("");
  const [selectedPagador, setSelectedPagador] = useState<Pagador | null>(null);

  // Form states - Entradas
  const [dataTransacao, setDataTransacao] = useState("");
  const [descricao, setDescricao] = useState("");
  const [valor, setValor] = useState("");
  const [responsavelId, setResponsavelId] = useState("");
  const [alunoId, setAlunoId] = useState("");
  const [metodoPagamento, setMetodoPagamento] = useState("");
  const [parcelasDisponiveis, setParcelasDisponiveis] = useState<ParcelaEvento[]>([]);
  const [parcelaSelecionadaId, setParcelaSelecionadaId] = useState("");
  const [observacoes, setObservacoes] = useState("");

  // Form states - Saídas
  const [dataSaida, setDataSaida] = useState("");
  const [descricaoSaida, setDescricaoSaida] = useState("");
  const [valorSaida, setValorSaida] = useState("");
  const [metodoPagamentoSaida, setMetodoPagamentoSaida] = useState("");

  // Dialog states
  const [editingTransaction, setEditingTransaction] = useState<Transacao | null>(null);
  const [deletingTransaction, setDeletingTransaction] = useState<Transacao | null>(null);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [participantesKey, setParticipantesKey] = useState(0);
  
  // Search state for transactions
  const [searchTransacao, setSearchTransacao] = useState("");

  useEffect(() => {
    fetchEvento();
    fetchTransacoes();
    fetchResponsaveis();
    fetchPagadores();
    fetchAlunos();
  }, [eventoId]);

  useEffect(() => {
    if (responsavelId && selectedPagador) {
      // Se o pagador selecionado for um aluno maior, preenche automaticamente
      if (selectedPagador.tipo === 'aluno') {
        setAlunoId(responsavelId);
        const aluno = alunos.find(a => a.id === responsavelId);
        if (aluno?.turma_id) {
          fetchTurmaNome(aluno.turma_id);
        } else {
          setTurmaNome("Sem turma");
        }
        setAlunosFiltrados([]);
      } else {
        // Se for um responsável, filtra os alunos dele
        const filtered = alunos.filter(a => a.responsavel_id === responsavelId);
        setAlunosFiltrados(filtered);
        setAlunoId("");
        setTurmaNome("");
      }
    } else {
      setAlunosFiltrados([]);
      setAlunoId("");
      setTurmaNome("");
    }
  }, [responsavelId, selectedPagador, alunos]);

  useEffect(() => {
    if (alunoId) {
      const aluno = alunos.find(a => a.id === alunoId);
      if (aluno?.turma_id) {
        fetchTurmaNome(aluno.turma_id);
      } else {
        setTurmaNome("Sem turma");
      }

      // Sempre que o aluno mudar, carregar as parcelas pendentes
      const shouldFiltrarPorResponsavel = selectedPagador?.tipo === 'responsavel' && !!responsavelId;
      fetchParcelasPendentes(alunoId, shouldFiltrarPorResponsavel ? responsavelId : undefined);
    } else {
      setTurmaNome("");
      setParcelasDisponiveis([]);
    }
  }, [alunoId, alunos, selectedPagador, responsavelId]);

  const fetchEvento = async () => {
    try {
      const { data, error } = await supabase
        .from("eventos")
        .select("*")
        .eq("id", eventoId)
        .single();

      if (error) throw error;
      setEvento(data);
    } catch (error: any) {
      toast({
        title: "Erro ao carregar evento",
        description: error.message,
        variant: "destructive",
      });
      navigate("/financeiro/eventos");
    }
  };

  const fetchTransacoes = async () => {
    try {
      const { data, error } = await supabase
        .from("transacoes_eventos")
        .select(`
          *,
          alunos(nome_aluno),
          responsaveis(nome_completo)
        `)
        .eq("evento_id", eventoId)
        .order("data_transacao", { ascending: false });

      if (error) throw error;
      setTransacoes(data || []);
    } catch (error: any) {
      toast({
        title: "Erro ao carregar transações",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Filter transactions based on search
  const filteredTransacoes = transacoes.filter(t => {
    if (!searchTransacao) return true;
    const searchLower = searchTransacao.toLowerCase();
    const alunoNome = (t.alunos as any)?.nome_aluno?.toLowerCase() || "";
    const respNome = (t.responsaveis as any)?.nome_completo?.toLowerCase() || "";
    return alunoNome.includes(searchLower) || respNome.includes(searchLower);
  });

  const fetchResponsaveis = async () => {
    try {
      const { data, error } = await supabase
        .from("responsaveis")
        .select("id, nome_completo")
        .order("nome_completo");

      if (error) throw error;
      setResponsaveis(data || []);
    } catch (error: any) {
      console.error("Erro ao carregar responsáveis:", error);
    }
  };

  const fetchPagadores = async () => {
    try {
      const { data, error } = await supabase
        .from("pagadores_view" as any)
        .select("*");

      if (error) throw error;
      
      // Sort by nome
      const sortedData = (data || []).sort((a: any, b: any) => 
        (a.nome || '').localeCompare(b.nome || '')
      );
      
      setPagadores(sortedData as unknown as Pagador[]);
    } catch (error: any) {
      console.error("Erro ao carregar pagadores:", error);
    }
  };

  const handleEditTransaction = (transaction: Transacao) => {
    setEditingTransaction(transaction);
    setShowEditDialog(true);
  };

  const handleDeleteTransaction = (transaction: Transacao) => {
    setDeletingTransaction(transaction);
    setShowDeleteDialog(true);
  };

  const fetchAlunos = async () => {
    try {
      const { data, error } = await supabase
        .from("alunos")
        .select("id, nome_aluno, turma_id, responsavel_id")
        .order("nome_aluno");

      if (error) throw error;
      setAlunos(data || []);
    } catch (error: any) {
      console.error("Erro ao carregar alunos:", error);
    }
  };

  const fetchParcelasPendentes = async (alunoIdParam: string, responsavelIdParam?: string) => {
    if (!alunoIdParam || !eventoId) return;
    
    try {
      // Buscar participante do aluno no evento (com ou sem responsável)
      let query = supabase
        .from("participantes_evento")
        .select("id")
        .eq("evento_id", eventoId)
        .eq("aluno_id", alunoIdParam);
      
      // Se responsavelId foi fornecido, incluir na busca
      if (responsavelIdParam) {
        query = query.eq("responsavel_id", responsavelIdParam);
      }
      
      const { data: participante, error: participanteError } = await query.maybeSingle();

      if (participanteError) throw participanteError;
      
      if (!participante) {
        setParcelasDisponiveis([]);
        return;
      }

      // Buscar parcelas pendentes do participante
      const { data: parcelas, error: parcelasError } = await supabase
        .from("historico_parcelas_evento")
        .select("*")
        .eq("participante_id", participante.id)
        .eq("status_pagamento", "pendente")
        .order("numero_parcela");

      if (parcelasError) throw parcelasError;
      
      setParcelasDisponiveis(parcelas || []);
    } catch (error: any) {
      console.error("Erro ao carregar parcelas pendentes:", error);
      setParcelasDisponiveis([]);
    }
  };

  const fetchTurmaNome = async (turmaId: string) => {
    try {
      const { data, error } = await supabase
        .from("turmas")
        .select("nome")
        .eq("id", turmaId)
        .single();

      if (error) throw error;
      setTurmaNome(data?.nome || "");
    } catch (error: any) {
      setTurmaNome("");
    }
  };

  const calcularSaldo = () => {
    return transacoes.reduce((acc, t) => {
      return t.tipo_transacao === "Entrada" ? acc + Number(t.valor) : acc - Number(t.valor);
    }, 0);
  };

  const calcularTotalEntradas = () => {
    return transacoes
      .filter((t) => t.tipo_transacao === "Entrada")
      .reduce((acc, t) => acc + Number(t.valor), 0);
  };

  const calcularTotalSaidas = () => {
    return transacoes
      .filter((t) => t.tipo_transacao === "Saída")
      .reduce((acc, t) => acc + Number(t.valor), 0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!dataTransacao || !descricao || !valor || !metodoPagamento) {
      toast({
        title: "Campos obrigatórios",
        description: "Preencha todos os campos obrigatórios marcados com *",
        variant: "destructive",
      });
      return;
    }

    // Validação: pelo menos um ID (responsável ou aluno) deve ser fornecido
    if (!responsavelId && !alunoId) {
      toast({
        title: "Erro ao registrar entrada",
        description: "Selecione pelo menos um aluno ou responsável para a transação",
        variant: "destructive",
      });
      return;
    }

    try {
      // Definir corretamente o responsável ligado à transação
      let finalResponsavelId: string | null = null;

      if (selectedPagador?.tipo === 'responsavel') {
        // Quando o pagador é um responsável, usamos o id dele
        finalResponsavelId = responsavelId || null;
      } else if (alunoId) {
        // Quando o pagador é o próprio aluno (maior de idade),
        // tentamos buscar um responsável vinculado; se não tiver, fica null
        const aluno = alunos.find(a => a.id === alunoId);
        if (aluno?.responsavel_id) {
          finalResponsavelId = aluno.responsavel_id;
        }
      }

      // 1. Inserir na tabela transacoes_eventos
      const parcelaInfo = parcelasDisponiveis.find(p => p.id === parcelaSelecionadaId);
      const { error: transacaoError } = await supabase.from("transacoes_eventos").insert({
        evento_id: eventoId,
        data_transacao: dataTransacao,
        descricao,
        tipo_transacao: "Entrada",
        valor: parseFloat(valor),
        responsavel_id: finalResponsavelId,
        aluno_id: alunoId || null,
        parcela_referente: parcelaInfo ? `Parcela ${parcelaInfo.numero_parcela}` : null,
        metodo_pagamento: metodoPagamento,
        observacoes: observacoes || null,
      });

      if (transacaoError) throw transacaoError;

      // 2. Se uma parcela foi selecionada, atualizar seu status para "pago"
      if (parcelaSelecionadaId && parcelaInfo) {
        const { error: parcelaError } = await supabase
          .from("historico_parcelas_evento")
          .update({ 
            status_pagamento: "pago",
            data_pagamento: dataTransacao
          })
          .eq("id", parcelaSelecionadaId);

        if (parcelaError) throw parcelaError;
      }

      // 3. Dual Entry: Inserir no livro_caixa principal (EXCETO Cartão e Dinheiro)
      const metodosExcluidos = ["Cartão", "Dinheiro"];
      if (!metodosExcluidos.includes(metodoPagamento)) {
        const dataMovimento = new Date(dataTransacao);
        const categoriaDinamica = `Eventos: ${evento?.nome_evento || "Sem Nome"}`;
        
        const { error: caixaError } = await supabase.from("caixa").insert({
          tipo_movimento: "ENTRADA",
          categoria: categoriaDinamica,
          descricao,
          valor: parseFloat(valor),
          data_movimento: dataTransacao,
          mes_caixa: dataMovimento.getMonth() + 1,
          ano_caixa: dataMovimento.getFullYear(),
          pagador: selectedPagador?.nome || "Evento",
        });

        if (caixaError) throw caixaError;
      }

      toast({
        title: "Entrada registrada",
        description: metodosExcluidos.includes(metodoPagamento) 
          ? "Entrada adicionada com sucesso no evento" 
          : "Entrada adicionada com sucesso no evento e no livro caixa",
      });

      setDataTransacao("");
      setDescricao("");
      setValor("");
      setResponsavelId("");
      setAlunoId("");
      setMetodoPagamento("");
      setObservacoes("");
      setParcelaSelecionadaId("");
      setParcelasDisponiveis([]);
      setSelectedPagador(null);
      fetchTransacoes();
      setParticipantesKey(prev => prev + 1); // Atualiza o componente de participantes
    } catch (error: any) {
      toast({
        title: "Erro ao registrar entrada",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleSubmitSaida = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!dataSaida || !descricaoSaida || !valorSaida || !metodoPagamentoSaida) {
      toast({
        title: "Campos obrigatórios",
        description: "Preencha todos os campos obrigatórios marcados com *",
        variant: "destructive",
      });
      return;
    }

    try {
      // 1. Inserir na tabela transacoes_eventos
      const { error: transacaoError } = await supabase.from("transacoes_eventos").insert({
        evento_id: eventoId,
        data_transacao: dataSaida,
        descricao: descricaoSaida,
        tipo_transacao: "Saída",
        valor: parseFloat(valorSaida),
        metodo_pagamento: metodoPagamentoSaida,
      });

      if (transacaoError) throw transacaoError;

      // 2. Dual Entry: Inserir no livro caixa principal (EXCETO Cartão e Dinheiro)
      const metodosExcluidos = ["Cartão", "Dinheiro"];
      if (!metodosExcluidos.includes(metodoPagamentoSaida)) {
        const dataMovimento = new Date(dataSaida);
        const categoriaDinamica = `Eventos: ${evento?.nome_evento || "Sem Nome"}`;
        
        const { error: caixaError } = await supabase.from("caixa").insert({
          data_movimento: dataSaida,
          tipo_movimento: "SAIDA",
          categoria: categoriaDinamica,
          descricao: descricaoSaida,
          valor: parseFloat(valorSaida),
          mes_caixa: dataMovimento.getMonth() + 1,
          ano_caixa: dataMovimento.getFullYear(),
          pagador: "N/A",
        });

        if (caixaError) throw caixaError;
      }

      toast({
        title: "Saída registrada",
        description: metodosExcluidos.includes(metodoPagamentoSaida)
          ? "Despesa adicionada com sucesso no evento"
          : "Despesa adicionada com sucesso no evento e no livro caixa",
      });

      setDataSaida("");
      setDescricaoSaida("");
      setValorSaida("");
      setMetodoPagamentoSaida("");
      fetchTransacoes();
    } catch (error: any) {
      toast({
        title: "Erro ao registrar saída",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto p-6">
          <p className="text-muted-foreground">Carregando...</p>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto p-6">
        <Button variant="ghost" onClick={() => navigate("/financeiro/eventos")} className="mb-4">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Voltar para Eventos
        </Button>

        {evento && (
          <>
            <div className="mb-6">
              <h1 className="text-3xl font-bold text-foreground mb-2">{evento.nome_evento}</h1>
              <p className="text-muted-foreground">
                {format(new Date(evento.data_evento + "T00:00:00"), "dd 'de' MMMM 'de' yyyy", {
                  locale: ptBR,
                })}{" "}
                - {evento.status_evento}
              </p>
            </div>

            {/* Cards de Resumo */}
            <div className="grid gap-4 md:grid-cols-3 mb-8">
              <Card className="border-l-4 border-l-primary">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Saldo Total
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-5 w-5 text-primary" />
                    <p
                      className={`text-2xl font-bold ${
                        calcularSaldo() >= 0 ? "text-green-600" : "text-destructive"
                      }`}
                    >
                      R$ {calcularSaldo().toFixed(2)}
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-l-4 border-l-green-500">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Total de Entradas
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-green-600" />
                    <p className="text-2xl font-bold text-green-600">
                      R$ {calcularTotalEntradas().toFixed(2)}
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-l-4 border-l-destructive">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Total de Saídas
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2">
                    <TrendingDown className="h-5 w-5 text-destructive" />
                    <p className="text-2xl font-bold text-destructive">
                      R$ {calcularTotalSaidas().toFixed(2)}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Formulários de Transações */}
            <div className="grid gap-8 md:grid-cols-2 mb-8">
              {/* Formulário de Nova Entrada */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Plus className="h-5 w-5" />
                    Lançar Nova Entrada (Recebimento)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="responsavel">Responsável Pagador *</Label>
                      <Combobox
                        value={responsavelId}
                        onValueChange={(value) => {
                          setResponsavelId(value);
                          const pagador = pagadores.find(p => p.id === value);
                          setSelectedPagador(pagador || null);
                        }}
                        options={pagadores.map(p => ({
                          value: p.id,
                          label: `${p.nome}${p.tipo === 'aluno' ? ' (Aluno Maior)' : ''}`
                        }))}
                        placeholder="Busque e selecione o pagador..."
                        searchPlaceholder="Buscar pagador..."
                        emptyText="Nenhum pagador encontrado."
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="aluno">Aluno(a) *</Label>
                      <Combobox
                        value={alunoId}
                        onValueChange={(value) => {
                          setAlunoId(value);
                          setParcelaSelecionadaId("");
                        }}
                        options={selectedPagador?.tipo === 'aluno' 
                          ? [{ value: selectedPagador.id, label: selectedPagador.nome }]
                          : alunosFiltrados.map(a => ({ value: a.id, label: a.nome_aluno }))
                        }
                        placeholder={
                          !responsavelId 
                            ? "Selecione primeiro o pagador" 
                            : selectedPagador?.tipo === 'aluno'
                              ? selectedPagador.nome
                              : "Busque e selecione o aluno..."
                        }
                        searchPlaceholder="Buscar aluno..."
                        emptyText="Nenhum aluno encontrado."
                        disabled={!responsavelId || selectedPagador?.tipo === 'aluno'}
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 md:grid-cols-3">
                    <div className="space-y-2">
                      <Label htmlFor="turma">Turma</Label>
                      <Input
                        id="turma"
                        value={turmaNome}
                        readOnly
                        disabled
                        placeholder="Selecione um aluno"
                        className="bg-muted"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="data">Data *</Label>
                      <Input
                        id="data"
                        type="date"
                        value={dataTransacao}
                        onChange={(e) => setDataTransacao(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="valor">Valor (R$) *</Label>
                      <Input
                        id="valor"
                        type="number"
                        step="0.01"
                        min="0"
                        value={valor}
                        onChange={(e) => setValor(e.target.value)}
                        placeholder="0.00"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="parcela">Parcela Referente *</Label>
                      <Select 
                        value={parcelaSelecionadaId} 
                        onValueChange={(value) => {
                          setParcelaSelecionadaId(value);
                          const parcela = parcelasDisponiveis.find(p => p.id === value);
                          if (parcela) {
                            setValor(parcela.valor_parcela.toString());
                          }
                        }}
                        disabled={!alunoId || parcelasDisponiveis.length === 0}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder={
                            !alunoId 
                              ? "Selecione um aluno primeiro" 
                              : parcelasDisponiveis.length === 0 
                                ? "Nenhuma parcela pendente" 
                                : "Selecione a parcela"
                          } />
                        </SelectTrigger>
                        <SelectContent>
                          {parcelasDisponiveis.map((parcela) => (
                            <SelectItem key={parcela.id} value={parcela.id}>
                              Parcela {parcela.numero_parcela} - Vencimento: {parcela.data_vencimento.split('-').reverse().join('/')} - R$ {Number(parcela.valor_parcela).toFixed(2)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="metodo">Método de Pagamento *</Label>
                      <Select value={metodoPagamento} onValueChange={setMetodoPagamento}>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione o método" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Pix">Pix</SelectItem>
                          <SelectItem value="Dinheiro">Dinheiro</SelectItem>
                          <SelectItem value="Cartão de Crédito">Cartão de Crédito</SelectItem>
                          <SelectItem value="Cartão de Débito">Cartão de Débito</SelectItem>
                          <SelectItem value="Transferência">Transferência</SelectItem>
                          <SelectItem value="Boleto">Boleto</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="descricao">Descrição (Finalidade da Entrada) *</Label>
                    <Input
                      id="descricao"
                      value={descricao}
                      onChange={(e) => setDescricao(e.target.value)}
                      placeholder="Ex: Mensalidade, Taxa de Material, Uniforme"
                    />
                  </div>

                  <Button type="submit" className="w-full">
                    <Plus className="mr-2 h-4 w-4" />
                    Registrar Entrada
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Formulário de Nova Saída */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingDown className="h-5 w-5" />
                  Lançar Nova Saída (Despesa)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmitSaida} className="space-y-4">
                  <div className="grid gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="dataSaida">Data *</Label>
                      <Input
                        id="dataSaida"
                        type="date"
                        value={dataSaida}
                        onChange={(e) => setDataSaida(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="valorSaida">Valor (R$) *</Label>
                      <Input
                        id="valorSaida"
                        type="number"
                        step="0.01"
                        min="0"
                        value={valorSaida}
                        onChange={(e) => setValorSaida(e.target.value)}
                        placeholder="0.00"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="metodoSaida">Método de Pagamento *</Label>
                      <Select value={metodoPagamentoSaida} onValueChange={setMetodoPagamentoSaida}>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione o método" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Pix">Pix</SelectItem>
                          <SelectItem value="Dinheiro">Dinheiro</SelectItem>
                          <SelectItem value="Cartão de Crédito">Cartão de Crédito</SelectItem>
                          <SelectItem value="Cartão de Débito">Cartão de Débito</SelectItem>
                          <SelectItem value="Transferência">Transferência</SelectItem>
                          <SelectItem value="Boleto">Boleto</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="descricaoSaida">Descrição (Finalidade da Despesa) *</Label>
                      <Input
                        id="descricaoSaida"
                        value={descricaoSaida}
                        onChange={(e) => setDescricaoSaida(e.target.value)}
                        placeholder="Ex: Aluguel do Estúdio, Compra de Material"
                      />
                    </div>
                  </div>

                  <Button type="submit" className="w-full" variant="destructive">
                    <TrendingDown className="mr-2 h-4 w-4" />
                    Registrar Saída
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>

            {/* Extrato de Transações */}
            <Card>
              <CardHeader>
                <CardTitle>Extrato de Transações</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Campo de busca */}
                <div className="flex items-center gap-2">
                  <Input
                    placeholder="Buscar por pagador ou aluno..."
                    value={searchTransacao}
                    onChange={(e) => setSearchTransacao(e.target.value)}
                    className="max-w-sm"
                  />
                </div>

                {transacoes.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">
                    Nenhuma transação registrada para este evento
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Data</TableHead>
                          <TableHead>Descrição</TableHead>
                          <TableHead>Pagador</TableHead>
                          <TableHead>Aluno(a)</TableHead>
                          <TableHead>Entrada</TableHead>
                          <TableHead>Saída</TableHead>
                          <TableHead className="text-center">Ações</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredTransacoes.map((transacao) => (
                          <TableRow key={transacao.id}>
                            <TableCell>
                              {format(
                                new Date(transacao.data_transacao + "T00:00:00"),
                                "dd/MM/yyyy"
                              )}
                            </TableCell>
                            <TableCell>{transacao.descricao}</TableCell>
                            <TableCell>
                              {(transacao as any).responsaveis?.nome_completo || 
                               (transacao as any).alunos?.nome_aluno || 
                               "-"}
                            </TableCell>
                            <TableCell>
                              {(transacao as any).alunos?.nome_aluno || "-"}
                            </TableCell>
                            <TableCell>
                              {transacao.tipo_transacao === "Entrada" ? (
                                <div className="flex flex-col">
                                  <span className="text-green-600 font-medium">
                                    R$ {Number(transacao.valor).toFixed(2)}
                                  </span>
                                  {transacao.metodo_pagamento && (
                                    <span className="text-xs text-muted-foreground">
                                      {transacao.metodo_pagamento}
                                    </span>
                                  )}
                                </div>
                              ) : (
                                "-"
                              )}
                            </TableCell>
                            <TableCell>
                              {transacao.tipo_transacao === "Saída" ? (
                                <span className="text-destructive font-medium">
                                  R$ {Number(transacao.valor).toFixed(2)}
                                </span>
                              ) : (
                                "-"
                              )}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center justify-center gap-2">
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  onClick={() => handleEditTransaction(transacao)}
                                  title="Editar transação"
                                >
                                  <Pencil className="h-4 w-4" />
                                </Button>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  onClick={() => handleDeleteTransaction(transacao)}
                                  title="Excluir transação"
                                  className="text-destructive hover:text-destructive"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Módulo de Participantes */}
            <ParticipantesEvento key={participantesKey} eventoId={eventoId!} />
          </>
        )}

        {/* Dialogs */}
        <EditTransactionDialog
          transaction={editingTransaction}
          open={showEditDialog}
          onOpenChange={setShowEditDialog}
          onSuccess={fetchTransacoes}
        />
        <DeleteTransactionDialog
          transaction={deletingTransaction}
          open={showDeleteDialog}
          onOpenChange={setShowDeleteDialog}
          onSuccess={fetchTransacoes}
        />
      </main>
    </div>
  );
};

export default FinanceiroEventoDetalhes;