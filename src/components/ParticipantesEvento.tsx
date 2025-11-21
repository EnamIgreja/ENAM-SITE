import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Combobox } from "@/components/ui/combobox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Plus, Users, Pencil, Trash2, Eye } from "lucide-react";
import { EditParticipanteDialog } from "./EditParticipanteDialog";
import { DeleteParticipanteDialog } from "./DeleteParticipanteDialog";
import { ParcelasDetalhesDialog } from "./ParcelasDetalhesDialog";

interface Aluno {
  id: string;
  nome_aluno: string;
  maior_de_idade: boolean;
  responsavel_id: string | null;
}

interface Responsavel {
  id: string;
  nome_completo: string;
}

interface Turma {
  id: string;
  nome: string;
}

interface Participante {
  id: string;
  aluno_id: string;
  responsavel_id: string | null;
  turma_id: string;
  metodo_pagamento: string;
  valor_total_participacao: number;
  numero_parcelas: number;
  data_primeira_parcela: string | null;
  situacao_pagamento: string;
  alunos: { nome_aluno: string };
  responsaveis: { nome_completo: string } | null;
  turmas: { nome: string };
  proximaParcelaData?: string | null;
  todasParcelasPagas?: boolean;
}

interface ParticipantesEventoProps {
  eventoId: string;
}

export function ParticipantesEvento({ eventoId }: ParticipantesEventoProps) {
  const { toast } = useToast();
  const [showForm, setShowForm] = useState(false);
  const [participantes, setParticipantes] = useState<Participante[]>([]);
  const [alunos, setAlunos] = useState<Aluno[]>([]);
  const [responsaveis, setResponsaveis] = useState<Responsavel[]>([]);
  const [turmas, setTurmas] = useState<Turma[]>([]);
  const [alunosFiltrados, setAlunosFiltrados] = useState<Turma[]>([]);
  const [editingParticipante, setEditingParticipante] = useState<Participante | null>(null);
  const [deletingParticipante, setDeletingParticipante] = useState<Participante | null>(null);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [viewingParticipanteId, setViewingParticipanteId] = useState<string | null>(null);
  const [viewingAlunoNome, setViewingAlunoNome] = useState("");
  const [showParcelasDialog, setShowParcelasDialog] = useState(false);

  // Form states
  const [alunoId, setAlunoId] = useState("");
  const [responsavelId, setResponsavelId] = useState("");
  const [turmaId, setTurmaId] = useState("");
  const [metodoPagamento, setMetodoPagamento] = useState("");
  const [valorTotal, setValorTotal] = useState("");
  const [numeroParcelas, setNumeroParcelas] = useState("1");
  const [datasVencimento, setDatasVencimento] = useState<string[]>([]);
  
  // Search state
  const [searchParticipante, setSearchParticipante] = useState("");

  useEffect(() => {
    fetchParticipantes();
    fetchAlunos();
    fetchResponsaveis();
    fetchTurmas();
  }, [eventoId]);

  useEffect(() => {
    if (alunoId) {
      const aluno = alunos.find(a => a.id === alunoId);
      if (aluno) {
        // Se o aluno é menor de idade, sugerir o responsável vinculado
        if (!aluno.maior_de_idade && aluno.responsavel_id) {
          setResponsavelId(aluno.responsavel_id);
        }
        // Filtrar turmas do aluno
        fetchTurmasDoAluno(alunoId);
      }
    }
  }, [alunoId, alunos]);

  // Gerar campos de data conforme o número de parcelas
  useEffect(() => {
    const numParcelas = parseInt(numeroParcelas) || 1;
    const currentDates = [...datasVencimento];
    
    if (currentDates.length < numParcelas) {
      // Adicionar mais campos se aumentou o número de parcelas
      setDatasVencimento([...currentDates, ...new Array(numParcelas - currentDates.length).fill("")]);
    } else if (currentDates.length > numParcelas) {
      // Remover campos extras se diminuiu o número de parcelas
      setDatasVencimento(currentDates.slice(0, numParcelas));
    }
  }, [numeroParcelas]);

  const fetchParticipantes = async () => {
    try {
      const { data, error } = await supabase
        .from("participantes_evento")
        .select(`
          *,
          alunos!inner(nome_aluno),
          responsaveis(nome_completo),
          turmas!inner(nome)
        `)
        .eq("evento_id", eventoId);

      if (error) throw error;
      
      // Para cada participante, buscar a próxima parcela pendente
      const participantesComDatas = await Promise.all((data || []).map(async (participante) => {
        const { data: parcelas } = await supabase
          .from("historico_parcelas_evento")
          .select("data_vencimento, status_pagamento")
          .eq("participante_id", participante.id)
          .eq("status_pagamento", "pendente")
          .order("numero_parcela")
          .limit(1);
        
        const { data: todasParcelas } = await supabase
          .from("historico_parcelas_evento")
          .select("status_pagamento")
          .eq("participante_id", participante.id);
        
        const todasPagas = todasParcelas?.every(p => p.status_pagamento === "pago");
        
        return {
          ...participante,
          proximaParcelaData: parcelas && parcelas.length > 0 ? parcelas[0].data_vencimento : null,
          todasParcelasPagas: todasPagas || false,
        };
      }));
      
      setParticipantes(participantesComDatas);
    } catch (error: any) {
      console.error("Erro ao carregar participantes:", error);
    }
  };

  const fetchAlunos = async () => {
    try {
      const { data, error } = await supabase
        .from("alunos")
        .select("id, nome_aluno, maior_de_idade, responsavel_id")
        .eq("is_active", true)
        .order("nome_aluno");

      if (error) throw error;
      setAlunos(data || []);
    } catch (error: any) {
      console.error("Erro ao carregar alunos:", error);
    }
  };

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

  const fetchTurmas = async () => {
    try {
      const { data, error } = await supabase
        .from("turmas")
        .select("id, nome")
        .order("nome");

      if (error) throw error;
      setTurmas(data || []);
    } catch (error: any) {
      console.error("Erro ao carregar turmas:", error);
    }
  };

  const fetchTurmasDoAluno = async (alunoId: string) => {
    try {
      const { data, error } = await supabase
        .from("alunos")
        .select("turma_id, turmas(id, nome)")
        .eq("id", alunoId);

      if (error) throw error;
      
      if (data && data.length > 0 && data[0].turmas) {
        setAlunosFiltrados([data[0].turmas] as any);
        setTurmaId(data[0].turma_id || "");
      } else {
        setAlunosFiltrados([]);
        setTurmaId("");
      }
    } catch (error: any) {
      setAlunosFiltrados([]);
      setTurmaId("");
    }
  };

  const handleEditParticipante = (participante: Participante) => {
    setEditingParticipante(participante);
    setShowEditDialog(true);
  };

  const handleDeleteParticipante = (participante: Participante) => {
    setDeletingParticipante(participante);
    setShowDeleteDialog(true);
  };

  const handleViewParcelas = (participante: Participante) => {
    setViewingParticipanteId(participante.id);
    setViewingAlunoNome(participante.alunos.nome_aluno);
    setShowParcelasDialog(true);
  };

  // Filter participants based on search
  const filteredParticipantes = participantes.filter(p => {
    if (!searchParticipante) return true;
    const searchLower = searchParticipante.toLowerCase();
    const alunoNome = p.alunos?.nome_aluno?.toLowerCase() || "";
    const respNome = p.responsaveis?.nome_completo?.toLowerCase() || "";
    return alunoNome.includes(searchLower) || respNome.includes(searchLower);
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!alunoId || !turmaId || !metodoPagamento || !valorTotal || !numeroParcelas) {
      toast({
        title: "Campos obrigatórios",
        description: "Preencha todos os campos obrigatórios",
        variant: "destructive",
      });
      return;
    }

    const aluno = alunos.find(a => a.id === alunoId);
    if (!aluno?.maior_de_idade && !responsavelId) {
      toast({
        title: "Responsável obrigatório",
        description: "Alunos menores de idade precisam ter um responsável vinculado",
        variant: "destructive",
      });
      return;
    }

    // Validar datas de vencimento
    const numParcelas = parseInt(numeroParcelas);
    const datasPreenchidas = datasVencimento.filter(d => d && d.trim() !== "");
    if (datasPreenchidas.length !== numParcelas) {
      toast({
        title: "Datas de vencimento obrigatórias",
        description: `Preencha as datas de vencimento para todas as ${numParcelas} parcelas`,
        variant: "destructive",
      });
      return;
    }

    try {
      // Inserir participante
      const { data: participanteData, error: participanteError } = await supabase
        .from("participantes_evento")
        .insert({
          evento_id: eventoId,
          aluno_id: alunoId,
          responsavel_id: aluno?.maior_de_idade ? null : responsavelId,
          turma_id: turmaId,
          metodo_pagamento: metodoPagamento,
          valor_total_participacao: parseFloat(valorTotal),
          numero_parcelas: numParcelas,
          data_primeira_parcela: datasVencimento[0],
        })
        .select()
        .single();

      if (participanteError) throw participanteError;

      // Inserir histórico de parcelas com datas customizadas
      const valorParcela = parseFloat(valorTotal) / numParcelas;
      const parcelasInsert = datasVencimento.map((dataVencimento, index) => ({
        participante_id: participanteData.id,
        numero_parcela: index + 1,
        data_vencimento: dataVencimento,
        valor_parcela: valorParcela,
        status_pagamento: "pendente",
      }));

      const { error: parcelasError } = await supabase
        .from("historico_parcelas_evento")
        .insert(parcelasInsert);

      if (parcelasError) throw parcelasError;

      toast({
        title: "Participante adicionado",
        description: "O participante foi cadastrado com sucesso",
      });

      // Reset form
      setAlunoId("");
      setResponsavelId("");
      setTurmaId("");
      setMetodoPagamento("");
      setValorTotal("");
      setNumeroParcelas("1");
      setShowForm(false);
      fetchParticipantes();
    } catch (error: any) {
      toast({
        title: "Erro ao adicionar participante",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const alunoOptions = alunos.map(a => ({
    value: a.id,
    label: a.nome_aluno
  }));

  const responsavelOptions = responsaveis.map(r => ({
    value: r.id,
    label: r.nome_completo
  }));

  const turmaOptions = (alunosFiltrados.length > 0 ? alunosFiltrados : turmas).map(t => ({
    value: t.id,
    label: t.nome
  }));

  const alunoSelecionado = alunos.find(a => a.id === alunoId);
  const isResponsavelOptional = alunoSelecionado?.maior_de_idade;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Participantes do Evento
          </CardTitle>
          <Button onClick={() => setShowForm(!showForm)} size="sm">
            <Plus className="mr-2 h-4 w-4" />
            Adicionar Participante
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {showForm && (
          <form onSubmit={handleSubmit} className="space-y-4 p-4 border rounded-lg bg-muted/50">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Aluno(a) *</Label>
                <Combobox
                  value={alunoId}
                  onValueChange={setAlunoId}
                  options={alunoOptions}
                  placeholder="Buscar aluno..."
                  emptyText="Nenhum aluno encontrado"
                  searchPlaceholder="Buscar..."
                />
              </div>
              <div className="space-y-2">
                <Label>Responsável {!isResponsavelOptional && "*"}</Label>
                <Combobox
                  value={responsavelId}
                  onValueChange={setResponsavelId}
                  options={responsavelOptions}
                  placeholder="Buscar responsável..."
                  emptyText="Nenhum responsável encontrado"
                  searchPlaceholder="Buscar..."
                  disabled={!alunoId}
                />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Turma *</Label>
                <Combobox
                  value={turmaId}
                  onValueChange={setTurmaId}
                  options={turmaOptions}
                  placeholder="Selecionar turma..."
                  emptyText="Nenhuma turma encontrada"
                  searchPlaceholder="Buscar..."
                  disabled={!alunoId}
                />
              </div>
              <div className="space-y-2">
                <Label>Método de Pagamento *</Label>
                <Select value={metodoPagamento} onValueChange={setMetodoPagamento}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione" />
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

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Valor Total (R$) *</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={valorTotal}
                  onChange={(e) => setValorTotal(e.target.value)}
                  placeholder="0.00"
                />
              </div>
              <div className="space-y-2">
                <Label>Número de Parcelas *</Label>
                <Input
                  type="number"
                  min="1"
                  value={numeroParcelas}
                  onChange={(e) => setNumeroParcelas(e.target.value)}
                />
              </div>
            </div>

            {parseInt(numeroParcelas) > 0 && (
              <div className="space-y-4">
                <Label className="text-base font-semibold">Datas de Vencimento das Parcelas *</Label>
                <div className="grid gap-4 md:grid-cols-2">
                  {datasVencimento.map((data, index) => (
                    <div key={index} className="space-y-2">
                      <Label>Parcela {index + 1}</Label>
                      <Input
                        type="date"
                        value={data}
                        onChange={(e) => {
                          const newDatas = [...datasVencimento];
                          newDatas[index] = e.target.value;
                          setDatasVencimento(newDatas);
                        }}
                        required
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-2 justify-end">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                Cancelar
              </Button>
              <Button type="submit">
                Adicionar Participante
              </Button>
            </div>
          </form>
        )}

        {/* Campo de busca */}
        <div className="flex items-center gap-2">
          <Input
            placeholder="Buscar por aluno ou responsável..."
            value={searchParticipante}
            onChange={(e) => setSearchParticipante(e.target.value)}
            className="max-w-sm"
          />
        </div>

        {participantes.length === 0 ? (
          <p className="text-muted-foreground text-center py-8">
            Nenhum participante cadastrado neste evento
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Aluno</TableHead>
                  <TableHead>Responsável</TableHead>
                  <TableHead>Turma</TableHead>
                  <TableHead>Situação</TableHead>
                  <TableHead>Forma de Pagamento</TableHead>
                  <TableHead>Data de Pagamento</TableHead>
                  <TableHead className="text-right">Valor Total</TableHead>
                  <TableHead className="text-center">Parcelas</TableHead>
                  <TableHead className="text-center">Ações</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
              {filteredParticipantes.map((participante) => (
                  <TableRow key={participante.id}>
                    <TableCell className="font-medium">{participante.alunos.nome_aluno}</TableCell>
                    <TableCell>
                      {participante.responsaveis?.nome_completo || "Próprio aluno"}
                    </TableCell>
                    <TableCell>{participante.turmas.nome}</TableCell>
                    <TableCell>
                      <Badge variant={participante.situacao_pagamento === "Participar" ? "default" : "secondary"}>
                        {participante.situacao_pagamento}
                      </Badge>
                    </TableCell>
                    <TableCell>{participante.metodo_pagamento}</TableCell>
                    <TableCell>
                      {participante.todasParcelasPagas ? (
                        <span className="text-green-600 font-semibold">Quitado</span>
                      ) : participante.proximaParcelaData ? (
                        new Date(participante.proximaParcelaData).toLocaleDateString("pt-BR")
                      ) : (
                        "-"
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      R$ {participante.valor_total_participacao.toFixed(2)}
                    </TableCell>
                    <TableCell className="text-center">
                      {participante.numero_parcelas}x
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex gap-2 justify-center">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleViewParcelas(participante)}
                          title="Ver detalhes das parcelas"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleEditParticipante(participante)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDeleteParticipante(participante)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        <EditParticipanteDialog
          open={showEditDialog}
          onOpenChange={setShowEditDialog}
          participante={editingParticipante}
          onSuccess={fetchParticipantes}
        />

        <DeleteParticipanteDialog
          open={showDeleteDialog}
          onOpenChange={setShowDeleteDialog}
          participante={deletingParticipante}
          onSuccess={fetchParticipantes}
        />

        <ParcelasDetalhesDialog
          open={showParcelasDialog}
          onOpenChange={setShowParcelasDialog}
          participanteId={viewingParticipanteId}
          alunoNome={viewingAlunoNome}
        />
      </CardContent>
    </Card>
  );
}
