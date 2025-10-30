import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Check, X, Phone, ChevronLeft, ChevronRight } from "lucide-react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, getDay } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";

interface Aluno {
  id: string;
  nome_aluno: string;
  nome_responsavel: string | null;
  telefone_celular: string | null;
  maior_de_idade: boolean;
  turma_id: string;
}

interface Presenca {
  aluno_id: string;
  status: "PRESENTE" | "AUSENTE" | "JUSTIFICADA";
}

interface Turma {
  id: string;
  nome: string;
  modalidade: string;
  dias_da_semana: string[];
}

interface AlunoStats {
  presencas: number;
  faltas: number;
  taxaPresenca: number;
}

const DIAS_SEMANA_MAP: { [key: number]: string } = {
  0: "Domingo",
  1: "Segunda",
  2: "Terça",
  3: "Quarta",
  4: "Quinta",
  5: "Sexta",
  6: "Sábado",
};

export const AttendanceList = () => {
  const [alunos, setAlunos] = useState<Aluno[]>([]);
  const [turmas, setTurmas] = useState<Turma[]>([]);
  const [selectedTurma, setSelectedTurma] = useState<string>("");
  const [presencas, setPresencas] = useState<Map<string, Presenca>>(new Map());
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [availableDates, setAvailableDates] = useState<Date[]>([]);
  const [currentMonthOffset, setCurrentMonthOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [alunosStats, setAlunosStats] = useState<Map<string, AlunoStats>>(new Map());
  const [isRegistered, setIsRegistered] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [localPresencas, setLocalPresencas] = useState<Map<string, Presenca>>(new Map());

  useEffect(() => {
    fetchTurmas();
  }, []);

  useEffect(() => {
    if (selectedTurma) {
      fetchAlunos();
      calculateAvailableDates();
    }
  }, [selectedTurma, currentMonthOffset]);

  useEffect(() => {
    if (selectedDate && selectedTurma) {
      fetchPresencas();
    }
  }, [selectedDate, selectedTurma]);

  useEffect(() => {
    if (selectedTurma && availableDates.length > 0) {
      fetchAlunosStats();
    }
  }, [selectedTurma, availableDates]);

  const fetchTurmas = async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Usuário não autenticado");

      const { data, error } = await supabase
        .from("turmas")
        .select("id, nome, modalidade, dias_da_semana")
        .order("nome");

      if (error) throw error;
      setTurmas(data || []);
      
      if (data && data.length > 0) {
        setSelectedTurma(data[0].id);
      }
    } catch (error: any) {
      toast.error("Erro ao carregar turmas: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const calculateAvailableDates = () => {
    const turma = turmas.find(t => t.id === selectedTurma);
    if (!turma || !turma.dias_da_semana || turma.dias_da_semana.length === 0) {
      setAvailableDates([]);
      return;
    }

    const today = new Date();
    const targetMonth = new Date(today.getFullYear(), today.getMonth() + currentMonthOffset, 1);
    const start = startOfMonth(targetMonth);
    const end = endOfMonth(targetMonth);
    const allDaysInMonth = eachDayOfInterval({ start, end });

    const filtered = allDaysInMonth.filter(date => {
      const dayOfWeek = getDay(date);
      const dayName = DIAS_SEMANA_MAP[dayOfWeek];
      return turma.dias_da_semana.includes(dayName);
    });

    setAvailableDates(filtered);
    
    // Set initial date to today if it's in the available dates, otherwise first available
    if (currentMonthOffset === 0) {
      const todayFormatted = format(today, "yyyy-MM-dd");
      const todayAvailable = filtered.find(d => format(d, "yyyy-MM-dd") === todayFormatted);
      setSelectedDate(todayAvailable || filtered[0] || today);
    } else if (filtered.length > 0) {
      setSelectedDate(filtered[0]);
    }
  };

  const fetchAlunos = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("alunos")
        .select("*")
        .eq("turma_id", selectedTurma)
        .eq("is_active", true)
        .order("nome_aluno");

      if (error) throw error;
      setAlunos(data || []);
    } catch (error: any) {
      toast.error("Erro ao carregar alunos: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchPresencas = async () => {
    try {
      const dateStr = format(selectedDate, "yyyy-MM-dd");
      const { data, error } = await supabase
        .from("presencas")
        .select("aluno_id, status")
        .eq("data", dateStr);

      if (error) throw error;

      const presencasMap = new Map<string, Presenca>();
      data?.forEach((p) => {
        presencasMap.set(p.aluno_id, {
          aluno_id: p.aluno_id,
          status: p.status as "PRESENTE" | "AUSENTE" | "JUSTIFICADA",
        });
      });
      setPresencas(presencasMap);
      setLocalPresencas(new Map(presencasMap));
      setIsRegistered(data && data.length > 0);
      setIsEditing(false);
    } catch (error: any) {
      toast.error("Erro ao carregar presenças: " + error.message);
    }
  };

  const fetchAlunosStats = async () => {
    try {
      const start = startOfMonth(availableDates[0]);
      const end = endOfMonth(availableDates[availableDates.length - 1]);

      const { data, error } = await supabase
        .from("presencas")
        .select("aluno_id, status, data")
        .eq("turma_id", selectedTurma)
        .gte("data", format(start, "yyyy-MM-dd"))
        .lte("data", format(end, "yyyy-MM-dd"));

      if (error) throw error;

      // Contar quantas aulas foram de fato registradas (datas únicas com pelo menos um registro)
      const datasComRegistro = new Set(data?.map(p => p.data) || []);
      const totalAulasRegistradas = datasComRegistro.size;

      const statsMap = new Map<string, AlunoStats>();

      alunos.forEach((aluno) => {
        const presencasAluno = data?.filter((p) => p.aluno_id === aluno.id) || [];
        const presencas = presencasAluno.filter((p) => p.status === "PRESENTE").length;
        const faltas = presencasAluno.filter((p) => p.status === "AUSENTE" || p.status === "JUSTIFICADA").length;
        const taxaPresenca = totalAulasRegistradas > 0 ? (presencas / totalAulasRegistradas) * 100 : 0;

        statsMap.set(aluno.id, {
          presencas,
          faltas,
          taxaPresenca: Math.round(taxaPresenca),
        });
      });

      setAlunosStats(statsMap);
    } catch (error: any) {
      toast.error("Erro ao carregar estatísticas: " + error.message);
    }
  };

  const handlePresenca = (
    alunoId: string,
    status: "PRESENTE" | "AUSENTE"
  ) => {
    setLocalPresencas((prev) => {
      const newMap = new Map(prev);
      const currentStatus = newMap.get(alunoId)?.status;
      
      // Se clicar no mesmo status, desmarca
      if (currentStatus === status) {
        newMap.delete(alunoId);
      } else {
        newMap.set(alunoId, { aluno_id: alunoId, status });
      }
      
      return newMap;
    });
  };

  const handleRegistrarPresencas = async () => {
    try {
      setSaving(true);
      const dateStr = format(selectedDate, "yyyy-MM-dd");

      const presencasArray = Array.from(localPresencas.values()).map((p) => ({
        aluno_id: p.aluno_id,
        turma_id: selectedTurma,
        data: dateStr,
        status: p.status,
      }));

      const { error } = await supabase.from("presencas").upsert(
        presencasArray,
        {
          onConflict: "aluno_id,turma_id,data",
        }
      );

      if (error) throw error;

      setPresencas(new Map(localPresencas));
      setIsRegistered(true);
      setIsEditing(false);
      await fetchAlunosStats();
      toast.success("Presenças registradas com sucesso!");
    } catch (error: any) {
      toast.error("Erro ao registrar presenças: " + error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEditar = () => {
    setIsEditing(true);
    setLocalPresencas(new Map(presencas));
  };

  const handleCancelarEdicao = () => {
    setIsEditing(false);
    setLocalPresencas(new Map(presencas));
  };

  const getPresencaStatus = (alunoId: string) => {
    if (isRegistered && !isEditing) {
      return presencas.get(alunoId)?.status;
    }
    return localPresencas.get(alunoId)?.status;
  };

  const todosAlunosMarcados = () => {
    return alunos.every((aluno) => localPresencas.has(aluno.id));
  };

  const formatPhone = (phone: string | null) => {
    if (!phone) return null;
    const cleaned = phone.replace(/\D/g, "");
    if (cleaned.length === 11) {
      return `(${cleaned.slice(0, 2)}) ${cleaned.slice(2, 7)}-${cleaned.slice(7)}`;
    }
    return phone;
  };

  const openWhatsApp = (phone: string | null) => {
    if (!phone) return;
    const cleaned = phone.replace(/\D/g, "");
    window.open(`https://wa.me/55${cleaned}`, "_blank");
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <p className="text-muted-foreground">Carregando...</p>
        </div>
      </div>
    );
  }

  const currentMonth = new Date(new Date().getFullYear(), new Date().getMonth() + currentMonthOffset, 1);
  const monthName = format(currentMonth, "MMMM yyyy", { locale: ptBR });

  return (
    <div className="space-y-4 pb-20">
      <Card>
        <CardHeader>
          <CardTitle>Selecionar Turma</CardTitle>
        </CardHeader>
        <CardContent>
          <Select value={selectedTurma} onValueChange={setSelectedTurma}>
            <SelectTrigger>
              <SelectValue placeholder="Selecione uma turma" />
            </SelectTrigger>
            <SelectContent>
              {turmas.map((turma) => (
                <SelectItem key={turma.id} value={turma.id}>
                  [{turma.modalidade}] {turma.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {selectedTurma && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setCurrentMonthOffset(prev => prev - 1)}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="capitalize">{monthName}</span>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setCurrentMonthOffset(prev => prev + 1)}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {availableDates.length === 0 ? (
              <p className="text-center text-muted-foreground py-4">
                Nenhum dia de aula neste mês
              </p>
            ) : (
              <div className="flex gap-2 overflow-x-auto pb-2">
                {availableDates.map((date) => {
                  const isSelected = format(date, "yyyy-MM-dd") === format(selectedDate, "yyyy-MM-dd");
                  return (
                    <Button
                      key={date.toISOString()}
                      variant={isSelected ? "default" : "outline"}
                      className={cn(
                        "flex-shrink-0 flex flex-col items-center min-w-[70px] h-auto py-3",
                        isSelected && "bg-primary"
                      )}
                      onClick={() => setSelectedDate(date)}
                    >
                      <span className="text-xs uppercase">
                        {format(date, "EEE", { locale: ptBR })}
                      </span>
                      <span className="text-2xl font-bold">
                        {format(date, "dd")}
                      </span>
                      <span className="text-xs">
                        {format(date, "MMM", { locale: ptBR })}
                      </span>
                    </Button>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <div className="space-y-3">
        {alunos.length === 0 ? (
          <Card>
            <CardContent className="py-8">
              <p className="text-center text-muted-foreground">
                Nenhum aluno encontrado.
              </p>
            </CardContent>
          </Card>
        ) : (
          alunos.map((aluno) => {
            const status = getPresencaStatus(aluno.id);
            const stats = alunosStats.get(aluno.id);
            const contactName = aluno.maior_de_idade
              ? aluno.nome_aluno
              : aluno.nome_responsavel || aluno.nome_aluno;

            return (
              <Card
                key={aluno.id}
                className={cn(
                  "transition-all",
                  status === "PRESENTE" && "border-green-500 bg-green-50/50",
                  status === "AUSENTE" && "border-red-500 bg-red-50/50"
                )}
              >
                <CardContent className="p-4 space-y-3">
                  <div>
                    <h3 className="font-semibold text-lg">{aluno.nome_aluno}</h3>
                    <p className="text-sm text-muted-foreground">
                      {aluno.maior_de_idade ? "Aluno" : "Responsável"}: {contactName}
                    </p>
                  </div>

                  {stats && (
                    <div className="flex gap-2 flex-wrap">
                      <Badge variant="secondary" className="bg-green-100 text-green-800">
                        Presenças: {stats.presencas}
                      </Badge>
                      <Badge variant="secondary" className="bg-red-100 text-red-800">
                        Faltas: {stats.faltas}
                      </Badge>
                      <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                        Taxa: {stats.taxaPresenca}%
                      </Badge>
                    </div>
                  )}

                  {aluno.telefone_celular && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full"
                      onClick={() => openWhatsApp(aluno.telefone_celular)}
                    >
                      <Phone className="mr-2 h-4 w-4" />
                      {formatPhone(aluno.telefone_celular)}
                    </Button>
                  )}

                   <div className="flex gap-2">
                    <Button
                      variant={status === "PRESENTE" ? "default" : "outline"}
                      className={cn(
                        "flex-1 h-12",
                        status === "PRESENTE" && "bg-green-600 hover:bg-green-700"
                      )}
                      onClick={() => handlePresenca(aluno.id, "PRESENTE")}
                      disabled={saving || (isRegistered && !isEditing)}
                    >
                      <Check className="mr-2 h-5 w-5" />
                      Presente
                    </Button>
                    <Button
                      variant={status === "AUSENTE" ? "default" : "outline"}
                      className={cn(
                        "flex-1 h-12",
                        status === "AUSENTE" && "bg-red-600 hover:bg-red-700"
                      )}
                      onClick={() => handlePresenca(aluno.id, "AUSENTE")}
                      disabled={saving || (isRegistered && !isEditing)}
                    >
                      <X className="mr-2 h-5 w-5" />
                      Falta
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {alunos.length > 0 && (
        <Card className="sticky bottom-0 bg-background border-t-2">
          <CardContent className="py-4">
            {!isRegistered || isEditing ? (
              <div className="space-y-2">
                {!todosAlunosMarcados() && (
                  <p className="text-sm text-muted-foreground text-center">
                    Marque todos os alunos antes de registrar
                  </p>
                )}
                <div className="flex gap-2">
                  <Button
                    onClick={handleRegistrarPresencas}
                    disabled={saving || !todosAlunosMarcados()}
                    className="flex-1 h-12"
                    size="lg"
                  >
                    {isEditing ? "Salvar Alterações" : "Registrar Presenças"}
                  </Button>
                  {isEditing && (
                    <Button
                      onClick={handleCancelarEdicao}
                      disabled={saving}
                      variant="outline"
                      className="h-12"
                      size="lg"
                    >
                      Cancelar
                    </Button>
                  )}
                </div>
              </div>
            ) : (
              <Button
                onClick={handleEditar}
                variant="outline"
                className="w-full h-12"
                size="lg"
              >
                Editar Presenças
              </Button>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};
