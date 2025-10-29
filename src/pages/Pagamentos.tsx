import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import Header from "@/components/Header";
import { useAuth } from "@/hooks/useAuth";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ExternalLink, Trash2, MessageCircle, FileCheck, Eye } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import UploadBoletoDialog from "@/components/UploadBoletoDialog";
import { UploadComprovanteDialog } from "@/components/UploadComprovanteDialog";
import { Upload } from "lucide-react";
import { ConfirmacaoBaixaDialog } from "@/components/ConfirmacaoBaixaDialog";

interface Aluno {
  id: string;
  nome_aluno: string;
  created_at: string;
  telefone_celular?: string;
  turma_id: string;
  nome_responsavel?: string;
  maior_de_idade?: boolean;
  bolsista?: boolean;
  turmas?: {
    nome: string;
    modalidade: string;
  };
}

interface Pagamento {
  id: string;
  aluno_id: string;
  mes_referencia: string;
  status: string;
  valor: number;
  boleto_url?: string;
  data_vencimento?: string;
  comprovante_url?: string;
  data_pagamento?: string;
  valor_pago?: number;
  nome_pagador?: string;
  valor_recebido?: number;
  data_recebimento?: string;
}

const meses = [
  { numero: 1, nome: "Janeiro" },
  { numero: 2, nome: "Fevereiro" },
  { numero: 3, nome: "Março" },
  { numero: 4, nome: "Abril" },
  { numero: 5, nome: "Maio" },
  { numero: 6, nome: "Junho" },
  { numero: 7, nome: "Julho" },
  { numero: 8, nome: "Agosto" },
  { numero: 9, nome: "Setembro" },
  { numero: 10, nome: "Outubro" },
  { numero: 11, nome: "Novembro" },
  { numero: 12, nome: "Dezembro" },
];

const statusLabels = {
  pendente: "Pendente",
  pago_boleto: "Pago (Boleto)",
  pago_pix: "Pago (Pix)",
  ausente: "Ausente",
};

const statusColors = {
  pendente: "bg-destructive/10 text-destructive border-destructive/20",
  pago_boleto: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 dark:text-emerald-400",
  pago_pix: "bg-blue-500/10 text-blue-600 border-blue-500/20 dark:text-blue-400",
  ausente: "bg-muted text-muted-foreground border-border",
} as const;

const Pagamentos = () => {
  const { loading: authLoading } = useAuth();
  const [alunos, setAlunos] = useState<Aluno[]>([]);
  const [pagamentos, setPagamentos] = useState<Pagamento[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploadComprovanteDialogOpen, setUploadComprovanteDialogOpen] = useState(false);
  const [selectedAluno, setSelectedAluno] = useState<{
    id: string;
    mes: number;
  } | null>(null);
  const [filtroModalidade, setFiltroModalidade] = useState<string>("todas");
  const [filtroTurma, setFiltroTurma] = useState<string>("todas");
  const [turmas, setTurmas] = useState<Array<{ id: string; nome: string; modalidade: string }>>([]);
  const anoAtual = new Date().getFullYear();
  const [anoSelecionado, setAnoSelecionado] = useState<number>(anoAtual);
  
  // Estados para o modal de confirmação de baixa
  const [confirmacaoBaixaOpen, setConfirmacaoBaixaOpen] = useState(false);
  const [baixaPendente, setBaixaPendente] = useState<{
    alunoId: string;
    mes: number;
    novoStatus: string;
    pagamentoId?: string;
    valorOriginal: number;
    modalidade?: string;
  } | null>(null);

  useEffect(() => {
    fetchData();
  }, [anoSelecionado]);

  const fetchData = async () => {
    setLoading(true);

    const { data: alunosData, error: alunosError } = await supabase
      .from("alunos")
      .select("id, nome_aluno, created_at, telefone_celular, turma_id, nome_responsavel, maior_de_idade, bolsista, turmas(nome, modalidade)")
      .order("nome_aluno");

    if (alunosError) {
      toast.error("Erro ao carregar alunos");
      setLoading(false);
      return;
    }

    const { data: turmasData, error: turmasError } = await supabase
      .from("turmas")
      .select("id, nome, modalidade")
      .order("nome");

    if (turmasError) {
      toast.error("Erro ao carregar turmas");
    } else {
      setTurmas(turmasData || []);
    }

    const { data: pagamentosData, error: pagamentosError } = await supabase
      .from("pagamentos")
      .select("id, aluno_id, mes_referencia, status, valor, boleto_url, data_vencimento, comprovante_url, data_pagamento, valor_pago, nome_pagador, valor_recebido, data_recebimento")
      .gte("mes_referencia", `${anoSelecionado}-01-01`)
      .lte("mes_referencia", `${anoSelecionado}-12-31`);

    if (pagamentosError) {
      toast.error("Erro ao carregar pagamentos");
      setLoading(false);
      return;
    }

    setAlunos(alunosData || []);
    setPagamentos(pagamentosData || []);
    setLoading(false);
  };

  const getPagamentoStatus = (alunoId: string, mes: number) => {
    const aluno = alunos.find(a => a.id === alunoId);
    if (!aluno) return "pendente";

    const mesFormatado = `${anoSelecionado}-${String(mes).padStart(2, "0")}-01`;
    const pagamento = pagamentos.find(
      (p) => p.aluno_id === alunoId && p.mes_referencia === mesFormatado
    );

    // Se tem pagamento registrado, retorna o status
    if (pagamento) return pagamento.status;

    // Verifica se o mês é anterior ao cadastro do aluno
    const dataCadastro = new Date(aluno.created_at);
    const mesReferencia = new Date(mesFormatado);
    
    if (mesReferencia < dataCadastro) {
      return "ausente";
    }

    return "pendente";
  };

  const getPagamentoId = (alunoId: string, mes: number) => {
    const mesFormatado = `${anoSelecionado}-${String(mes).padStart(2, "0")}-01`;
    const pagamento = pagamentos.find(
      (p) => p.aluno_id === alunoId && p.mes_referencia === mesFormatado
    );
    return pagamento?.id;
  };

  const getBoletoUrl = (alunoId: string, mes: number) => {
    const mesFormatado = `${anoSelecionado}-${String(mes).padStart(2, "0")}-01`;
    const pagamento = pagamentos.find(
      (p) => p.aluno_id === alunoId && p.mes_referencia === mesFormatado
    );
    return pagamento?.boleto_url;
  };

  const getComprovanteUrl = (alunoId: string, mes: number) => {
    const mesFormatado = `${anoSelecionado}-${String(mes).padStart(2, "0")}-01`;
    const pagamento = pagamentos.find(
      (p) => p.aluno_id === alunoId && p.mes_referencia === mesFormatado
    );
    return pagamento?.comprovante_url;
  };

  const getDataVencimento = (alunoId: string, mes: number) => {
    const mesFormatado = `${anoSelecionado}-${String(mes).padStart(2, "0")}-01`;
    const pagamento = pagamentos.find(
      (p) => p.aluno_id === alunoId && p.mes_referencia === mesFormatado
    );
    return pagamento?.data_vencimento;
  };

  const isPagamentoVencido = (alunoId: string, mes: number) => {
    const status = getPagamentoStatus(alunoId, mes);
    const dataVencimento = getDataVencimento(alunoId, mes);
    
    if (status !== "pendente" || !dataVencimento) return false;
    
    const hoje = new Date();
    const vencimento = new Date(dataVencimento);
    
    return hoje > vencimento;
  };

  const formatDataVencimento = (dataVencimento: string) => {
    const data = new Date(dataVencimento);
    const dia = String(data.getDate()).padStart(2, "0");
    const mes = String(data.getMonth() + 1).padStart(2, "0");
    return `${dia}/${mes}`;
  };

  const generateWhatsAppLink = (aluno: Aluno, mesNome: string, boletoUrl: string) => {
    const telefone = aluno.telefone_celular?.replace(/\D/g, '');
    if (!telefone) {
      toast.error("Telefone não cadastrado");
      return null;
    }

    const turmaNome = aluno.turmas?.nome || "Não informada";
    
    const mensagem = `Olá, a Paz do Senhor!
Tudo bem?

*Boleto referente a mensalidade do mês de ${mesNome}*

${boletoUrl}

*Orientações:*

✓ Enviar comprovante;
✓ Nome completo do Aluno(a): *${aluno.nome_aluno}*
✓ Turma: *${turmaNome}*`;

    const mensagemCodificada = encodeURIComponent(mensagem);
    return `https://wa.me/${telefone}?text=${mensagemCodificada}`;
  };

  const getModalidadeColors = (modalidade: string) => {
    switch (modalidade) {
      case 'Dança':
        return {
          bg: 'bg-[hsl(var(--danca-light))]',
          border: 'border-l-4 border-l-[hsl(var(--danca))]',
        };
      case 'Canto':
        return {
          bg: 'bg-[hsl(var(--canto-light))]',
          border: 'border-l-4 border-l-[hsl(var(--canto))]',
        };
      case 'Taekwondo':
        return {
          bg: 'bg-[hsl(var(--taekwondo-light))]',
          border: 'border-l-4 border-l-[hsl(var(--taekwondo))]',
        };
      case 'Instrumentos':
        return {
          bg: 'bg-[hsl(var(--instrumentos-light))]',
          border: 'border-l-4 border-l-[hsl(var(--instrumentos))]',
        };
      default:
        return {
          bg: '',
          border: '',
        };
    }
  };

  const removerBoleto = async (alunoId: string, mes: number, boletoUrl: string) => {
    try {
      // Extrair o nome do arquivo da URL
      const fileName = boletoUrl.split('/').pop();
      if (!fileName) {
        toast.error("URL do boleto inválida");
        return;
      }

      // Deletar arquivo do storage
      const { error: storageError } = await supabase.storage
        .from("boletos-mensalidade")
        .remove([fileName]);

      if (storageError) {
        console.error("Erro ao deletar arquivo:", storageError);
        toast.error("Erro ao remover arquivo do boleto");
        return;
      }

      // Atualizar registro de pagamento removendo o boleto_url
      const mesFormatado = `${anoSelecionado}-${String(mes).padStart(2, "0")}-01`;
      const pagamentoId = getPagamentoId(alunoId, mes);

      if (pagamentoId) {
        const { error: updateError } = await supabase
          .from("pagamentos")
          .update({ boleto_url: null, data_vencimento: null })
          .eq("id", pagamentoId);

        if (updateError) {
          toast.error("Erro ao atualizar registro de pagamento");
          return;
        }

        // Atualizar estado local
        setPagamentos(prev =>
          prev.map(p => p.id === pagamentoId ? { ...p, boleto_url: null, data_vencimento: undefined } : p)
        );

        toast.success("Boleto removido com sucesso!");
      }
    } catch (error) {
      console.error("Erro ao remover boleto:", error);
      toast.error("Erro ao remover boleto");
    }
  };

  const atualizarStatus = async (
    alunoId: string,
    mes: number,
    novoStatus: string
  ) => {
    // Se mudou para pago, abrir modal de confirmação
    if (novoStatus === "pago_boleto" || novoStatus === "pago_pix") {
      const mesFormatado = `${anoSelecionado}-${String(mes).padStart(2, "0")}-01`;
      const pagamentoId = getPagamentoId(alunoId, mes);
      const pagamento = pagamentos.find(
        (p) => p.aluno_id === alunoId && p.mes_referencia === mesFormatado
      );
      
      const aluno = alunos.find(a => a.id === alunoId);
      const modalidade = aluno?.turmas?.modalidade;
      
      const valorOriginal = pagamento?.valor || 100;
      
      setBaixaPendente({
        alunoId,
        mes,
        novoStatus,
        pagamentoId,
        valorOriginal,
        modalidade,
      });
      setConfirmacaoBaixaOpen(true);
      return;
    }

    // Para outros status, atualizar diretamente
    const mesFormatado = `${anoSelecionado}-${String(mes).padStart(2, "0")}-01`;
    const pagamentoId = getPagamentoId(alunoId, mes);

    if (pagamentoId) {
      const updateData: any = { status: novoStatus };

      const { error } = await supabase
        .from("pagamentos")
        .update(updateData)
        .eq("id", pagamentoId);

      if (error) {
        toast.error("Erro ao atualizar pagamento");
        return;
      }

      setPagamentos(prev => 
        prev.map(p => p.id === pagamentoId ? { ...p, ...updateData } : p)
      );
    } else {
      const { data, error } = await supabase.from("pagamentos").insert({
        aluno_id: alunoId,
        mes_referencia: mesFormatado,
        status: novoStatus,
        valor: 100,
      }).select();

      if (error) {
        toast.error("Erro ao criar pagamento");
        return;
      }

      if (data) {
        setPagamentos(prev => [...prev, ...data]);
      }
    }

    toast.success("Status atualizado!");
  };

  const confirmarBaixa = async (valorRecebido: number, dataRecebimento: string) => {
    if (!baixaPendente) return;

    const { alunoId, mes, novoStatus, pagamentoId } = baixaPendente;
    const mesFormatado = `${anoSelecionado}-${String(mes).padStart(2, "0")}-01`;

    try {
      let finalPagamentoId = pagamentoId;

      // Obter dados do aluno
      const aluno = alunos.find(a => a.id === alunoId);
      if (!aluno) {
        toast.error("Aluno não encontrado");
        return;
      }

      // Determinar o pagador
      const pagador = aluno.maior_de_idade 
        ? aluno.nome_aluno 
        : (aluno.nome_responsavel || aluno.nome_aluno);

      // Obter nome do mês
      const mesNome = meses.find(m => m.numero === mes)?.nome || `Mês ${mes}`;

      if (finalPagamentoId) {
        // Atualizar pagamento existente
        const updateData: any = {
          status: novoStatus,
          valor_pago: valorRecebido,
          data_pagamento: dataRecebimento,
          boleto_url: null,
        };

        const { error } = await supabase
          .from("pagamentos")
          .update(updateData)
          .eq("id", finalPagamentoId);

        if (error) {
          toast.error("Erro ao atualizar pagamento");
          return;
        }

        setPagamentos(prev =>
          prev.map(p => p.id === finalPagamentoId ? { ...p, ...updateData } : p)
        );
      } else {
        // Criar novo pagamento
        const { data, error } = await supabase
          .from("pagamentos")
          .insert({
            aluno_id: alunoId,
            mes_referencia: mesFormatado,
            status: novoStatus,
            valor: valorRecebido,
            valor_pago: valorRecebido,
            data_pagamento: dataRecebimento,
          })
          .select()
          .single();

        if (error) {
          toast.error("Erro ao criar pagamento");
          return;
        }

        if (data) {
          finalPagamentoId = data.id;
          setPagamentos(prev => [...prev, data]);
        }
      }

      // Criar registro no Livro Caixa
      const dataRecebimentoObj = new Date(dataRecebimento);
      const mesCaixa = dataRecebimentoObj.getMonth() + 1;
      const anoCaixa = dataRecebimentoObj.getFullYear();

      const { error: caixaError } = await supabase.from("caixa").insert({
        tipo_movimento: "ENTRADA",
        valor: valorRecebido,
        data_movimento: dataRecebimento,
        descricao: `Mensalidade de ${mesNome} - Aluno: ${aluno.nome_aluno}`,
        categoria: "Mensalidade",
        pagador: pagador,
        mes_caixa: mesCaixa,
        ano_caixa: anoCaixa,
        pagamento_id: finalPagamentoId,
      });

      if (caixaError) {
        console.error("Erro ao criar entrada no caixa:", caixaError);
        toast.error("Pagamento atualizado, mas erro ao registrar no Livro Caixa");
        return;
      }

      toast.success("Baixa realizada e registrada no Livro Caixa!");
      setBaixaPendente(null);
    } catch (error) {
      console.error("Erro ao confirmar baixa:", error);
      toast.error("Erro ao processar baixa");
    }
  };

  // Filtrar alunos
  const alunosFiltrados = alunos.filter(aluno => {
    const modalidadeMatch = filtroModalidade === "todas" || aluno.turmas?.modalidade === filtroModalidade;
    const turmaMatch = filtroTurma === "todas" || aluno.turma_id === filtroTurma;
    return modalidadeMatch && turmaMatch;
  });

  // Turmas filtradas por modalidade
  const turmasFiltradas = turmas.filter(turma => 
    filtroModalidade === "todas" || turma.modalidade === filtroModalidade
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-secondary/20">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold mb-2">Pagamentos {anoSelecionado}</h2>
          <p className="text-muted-foreground">
            Gerencie os pagamentos mensais de todos os alunos
          </p>
        </div>

        <div className="mb-6 flex flex-wrap gap-4">
          <div className="flex-1 min-w-[200px]">
            <label className="text-sm font-medium mb-2 block">Ano</label>
            <Select value={anoSelecionado.toString()} onValueChange={(value) => setAnoSelecionado(Number(value))}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o ano" />
              </SelectTrigger>
              <SelectContent>
                {[2023, 2024, 2025, 2026, 2027].map((ano) => (
                  <SelectItem key={ano} value={ano.toString()}>
                    {ano}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex-1 min-w-[200px]">
            <label className="text-sm font-medium mb-2 block">Modalidade</label>
            <Select value={filtroModalidade} onValueChange={(value) => {
              setFiltroModalidade(value);
              setFiltroTurma("todas");
            }}>
              <SelectTrigger>
                <SelectValue placeholder="Todas as modalidades" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todas">Todas as modalidades</SelectItem>
                <SelectItem value="Dança">Dança</SelectItem>
                <SelectItem value="Canto">Canto</SelectItem>
                <SelectItem value="Taekwondo">Taekwondo</SelectItem>
                <SelectItem value="Instrumentos">Instrumentos</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex-1 min-w-[200px]">
            <label className="text-sm font-medium mb-2 block">Turma</label>
            <Select value={filtroTurma} onValueChange={setFiltroTurma}>
              <SelectTrigger>
                <SelectValue placeholder="Todas as turmas" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todas">Todas as turmas</SelectItem>
                {turmasFiltradas.map((turma) => (
                  <SelectItem key={turma.id} value={turma.id}>
                    {turma.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {loading ? (
          <div className="space-y-4">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : (
          <div className="bg-card rounded-lg border shadow-sm overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="font-bold sticky left-0 bg-card z-10 min-w-[200px]">
                    Aluno
                  </TableHead>
                  {meses.map((mes) => (
                    <TableHead key={mes.numero} className="text-center min-w-[160px]">
                      {mes.nome}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {alunosFiltrados.map((aluno) => {
                  const colors = getModalidadeColors(aluno.turmas?.modalidade || '');
                  return (
                    <TableRow key={aluno.id} className={`${colors.bg} ${colors.border}`}>
                    <TableCell className="font-medium sticky left-0 z-10" style={{ backgroundColor: 'inherit' }}>
                      {aluno.nome_aluno}
                    </TableCell>
                    {meses.map((mes) => {
                      // Se o aluno é bolsista, mostrar "Isento"
                      if (aluno.bolsista) {
                        return (
                          <TableCell 
                            key={mes.numero} 
                            className="text-center p-2"
                          >
                            <Badge variant="secondary" className="bg-amber-500/10 text-amber-600 border-amber-500/20 dark:text-amber-400">
                              Isento
                            </Badge>
                          </TableCell>
                        );
                      }

                      const status = getPagamentoStatus(aluno.id, mes.numero);
                      const boletoUrl = getBoletoUrl(aluno.id, mes.numero);
                      const dataVencimento = getDataVencimento(aluno.id, mes.numero);
                      const isVencido = isPagamentoVencido(aluno.id, mes.numero);
                      return (
                        <TableCell 
                          key={mes.numero} 
                          className={`text-center p-2 ${isVencido ? 'border-2 border-destructive' : ''}`}
                        >
                          <div className="flex flex-col items-center gap-1">
                            <div className="flex items-center justify-center gap-1 w-full">
                              <Select
                                value={status}
                                onValueChange={(value) =>
                                  atualizarStatus(aluno.id, mes.numero, value)
                                }
                              >
                                <SelectTrigger className={`flex-1 border ${statusColors[status as keyof typeof statusColors]}`}>
                                  <SelectValue>
                                    <Badge variant="outline" className={`${statusColors[status as keyof typeof statusColors]} border-0`}>
                                      {statusLabels[status as keyof typeof statusLabels]}
                                    </Badge>
                                  </SelectValue>
                                </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="pendente">
                                  <Badge variant="outline" className={`${statusColors.pendente} border-0`}>
                                    Pendente
                                  </Badge>
                                </SelectItem>
                                <SelectItem value="pago_boleto">
                                  <Badge variant="outline" className={`${statusColors.pago_boleto} border-0`}>
                                    Pago (Boleto)
                                  </Badge>
                                </SelectItem>
                                <SelectItem value="pago_pix">
                                  <Badge variant="outline" className={`${statusColors.pago_pix} border-0`}>
                                    Pago (Pix)
                                  </Badge>
                                </SelectItem>
                                <SelectItem value="ausente">
                                  <Badge variant="outline" className={`${statusColors.ausente} border-0`}>
                                    Ausente
                                  </Badge>
                                </SelectItem>
                              </SelectContent>
                            </Select>
                            
                            {status === "pendente" && (
                              <>
                                {boletoUrl ? (
                                  <>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-8 w-8 p-0"
                                      onClick={() => window.open(boletoUrl, '_blank')}
                                      title="Visualizar boleto"
                                    >
                                      <ExternalLink className="h-4 w-4" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-8 w-8 p-0 text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300"
                                      onClick={() => {
                                        const whatsappLink = generateWhatsAppLink(aluno, mes.nome, boletoUrl);
                                        if (whatsappLink) {
                                          window.open(whatsappLink, '_blank');
                                        }
                                      }}
                                      title="Enviar lembrete via WhatsApp"
                                    >
                                      <MessageCircle className="h-4 w-4" />
                                    </Button>
                                    <AlertDialog>
                                      <AlertDialogTrigger asChild>
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                                          title="Remover boleto"
                                        >
                                          <Trash2 className="h-4 w-4" />
                                        </Button>
                                      </AlertDialogTrigger>
                                      <AlertDialogContent>
                                        <AlertDialogHeader>
                                          <AlertDialogTitle>Remover Boleto</AlertDialogTitle>
                                          <AlertDialogDescription>
                                            Tem certeza que deseja remover este boleto? Esta ação não pode ser desfeita.
                                          </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                          <AlertDialogAction
                                            onClick={() => removerBoleto(aluno.id, mes.numero, boletoUrl)}
                                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                          >
                                            Remover
                                          </AlertDialogAction>
                                        </AlertDialogFooter>
                                      </AlertDialogContent>
                                    </AlertDialog>
                                  </>
                                ) : (
                                  <UploadBoletoDialog
                                     alunoId={aluno.id}
                                     alunoNome={aluno.nome_aluno}
                                     mes={mes.numero}
                                     ano={anoSelecionado}
                                     modalidade={aluno.turmas?.modalidade}
                                     onUploadSuccess={fetchData}
                                   />
                                )}
                              </>
                            )}

                            {status === "pago_pix" && (
                              <>
                                {getComprovanteUrl(aluno.id, mes.numero) ? (
                                  <>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-8 w-8 p-0 text-green-600 hover:text-green-700 dark:text-green-400 dark:hover:text-green-300"
                                      onClick={() => window.open(getComprovanteUrl(aluno.id, mes.numero), "_blank")}
                                      title="Ver comprovante"
                                    >
                                      <Eye className="h-4 w-4" />
                                    </Button>
                                    <AlertDialog>
                                      <AlertDialogTrigger asChild>
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                                          title="Remover comprovante"
                                        >
                                          <Trash2 className="h-4 w-4" />
                                        </Button>
                                      </AlertDialogTrigger>
                                      <AlertDialogContent>
                                        <AlertDialogHeader>
                                          <AlertDialogTitle>Remover Comprovante</AlertDialogTitle>
                                          <AlertDialogDescription>
                                            Tem certeza que deseja remover este comprovante? Esta ação não pode ser desfeita.
                                          </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                           <AlertDialogAction
                                             onClick={async () => {
                                               const mesFormatado = `${anoSelecionado}-${String(mes.numero).padStart(2, "0")}-01`;
                                               const pagamentoId = getPagamentoId(aluno.id, mes.numero);
                                               const comprovanteUrl = getComprovanteUrl(aluno.id, mes.numero);

                                              if (pagamentoId && comprovanteUrl) {
                                                try {
                                                  // Extrair nome do arquivo
                                                  const fileName = comprovanteUrl.split('/').pop();
                                                  
                                                  // Deletar arquivo do storage
                                                  if (fileName) {
                                                    const { error: storageError } = await supabase.storage
                                                      .from("boletos-mensalidade")
                                                      .remove([fileName]);

                                                    if (storageError) {
                                                      console.error("Erro ao deletar arquivo:", storageError);
                                                    }
                                                  }

                                                  // Atualizar registro removendo comprovante_url
                                                  const { error: updateError } = await supabase
                                                    .from("pagamentos")
                                                    .update({ comprovante_url: null })
                                                    .eq("id", pagamentoId);

                                                  if (updateError) {
                                                    toast.error("Erro ao remover comprovante");
                                                  } else {
                                                    setPagamentos(prev =>
                                                      prev.map(p => p.id === pagamentoId ? { ...p, comprovante_url: null } : p)
                                                    );
                                                    toast.success("Comprovante removido com sucesso!");
                                                  }
                                                } catch (error) {
                                                  console.error("Erro:", error);
                                                  toast.error("Erro ao remover comprovante");
                                                }
                                              }
                                            }}
                                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                          >
                                            Remover
                                          </AlertDialogAction>
                                        </AlertDialogFooter>
                                      </AlertDialogContent>
                                    </AlertDialog>
                                  </>
                                ) : (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 px-2 text-green-600 hover:text-green-700"
                                    onClick={() => {
                                      setSelectedAluno({
                                        id: aluno.id,
                                        mes: mes.numero,
                                      });
                                      setUploadComprovanteDialogOpen(true);
                                    }}
                                    title="Anexar comprovante"
                                  >
                                    <FileCheck className="h-4 w-4 mr-1" />
                                    Comprovante
                                  </Button>
                                )}
                              </>
                            )}
                            </div>
                            
                            {dataVencimento && (
                              <div className={`text-xs mt-1 ${isVencido ? 'text-destructive font-semibold' : 'text-muted-foreground'}`}>
                                Vence em: {formatDataVencimento(dataVencimento)}
                              </div>
                            )}
                          </div>
                        </TableCell>
                      );
                    })}
                  </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </main>

      {selectedAluno && (
        <UploadComprovanteDialog
          open={uploadComprovanteDialogOpen}
          onOpenChange={setUploadComprovanteDialogOpen}
          alunoId={selectedAluno.id}
          mesReferencia={`${anoAtual}-${selectedAluno.mes
            .toString()
            .padStart(2, "0")}-01`}
          onUploadComplete={fetchData}
          pagamentoId={getPagamentoId(selectedAluno.id, selectedAluno.mes)}
        />
      )}

      <ConfirmacaoBaixaDialog
        open={confirmacaoBaixaOpen}
        onOpenChange={setConfirmacaoBaixaOpen}
        valorOriginal={baixaPendente?.valorOriginal || 100}
        modalidade={baixaPendente?.modalidade}
        onConfirm={confirmarBaixa}
      />
    </div>
  );
};

export default Pagamentos;
