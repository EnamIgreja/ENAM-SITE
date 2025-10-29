import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toast } from "sonner";
import { Check, X, Phone, CalendarIcon } from "lucide-react";
import { format } from "date-fns";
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

export const AttendanceList = () => {
  const [alunos, setAlunos] = useState<Aluno[]>([]);
  const [presencas, setPresencas] = useState<Map<string, Presenca>>(new Map());
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchAlunos();
    fetchPresencas();
  }, [selectedDate]);

  const fetchAlunos = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("alunos")
        .select("*")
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
    } catch (error: any) {
      toast.error("Erro ao carregar presenças: " + error.message);
    }
  };

  const handlePresenca = async (
    alunoId: string,
    turmaId: string,
    status: "PRESENTE" | "AUSENTE"
  ) => {
    try {
      setSaving(true);
      const dateStr = format(selectedDate, "yyyy-MM-dd");

      const { error } = await supabase.from("presencas").upsert(
        {
          aluno_id: alunoId,
          turma_id: turmaId,
          data: dateStr,
          status: status,
        },
        {
          onConflict: "aluno_id,turma_id,data",
        }
      );

      if (error) throw error;

      // Atualizar estado local
      setPresencas((prev) => {
        const newMap = new Map(prev);
        newMap.set(alunoId, { aluno_id: alunoId, status });
        return newMap;
      });

      toast.success(`Presença registrada: ${status}`);
    } catch (error: any) {
      toast.error("Erro ao registrar presença: " + error.message);
    } finally {
      setSaving(false);
    }
  };

  const getPresencaStatus = (alunoId: string) => {
    return presencas.get(alunoId)?.status;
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

  return (
    <div className="space-y-4 pb-20">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Selecionar Data</span>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "justify-start text-left font-normal",
                    !selectedDate && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {selectedDate ? (
                    format(selectedDate, "dd/MM/yyyy", { locale: ptBR })
                  ) : (
                    <span>Selecione a data</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="end">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={(date) => date && setSelectedDate(date)}
                  initialFocus
                  locale={ptBR}
                />
              </PopoverContent>
            </Popover>
          </CardTitle>
        </CardHeader>
      </Card>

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
                      onClick={() => handlePresenca(aluno.id, aluno.turma_id, "PRESENTE")}
                      disabled={saving}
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
                      onClick={() => handlePresenca(aluno.id, aluno.turma_id, "AUSENTE")}
                      disabled={saving}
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
    </div>
  );
};
