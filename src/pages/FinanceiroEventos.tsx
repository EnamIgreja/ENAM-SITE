import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Calendar, DollarSign, Plus, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useAuth } from "@/hooks/useAuth";

interface Evento {
  id: string;
  nome_evento: string;
  data_evento: string;
  status_evento: string;
  saldo?: number;
}

const FinanceiroEventos = () => {
  useAuth(true, true);
  const navigate = useNavigate();
  const { toast } = useToast();
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [loading, setLoading] = useState(true);
  const [nomeEvento, setNomeEvento] = useState("");
  const [dataEvento, setDataEvento] = useState("");
  const [statusEvento, setStatusEvento] = useState("Em Andamento");
  const [eventoParaDeletar, setEventoParaDeletar] = useState<Evento | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  useEffect(() => {
    fetchEventos();
  }, []);

  const fetchEventos = async () => {
    try {
      const { data: eventosData, error: eventosError } = await supabase
        .from("eventos")
        .select("*")
        .order("data_evento", { ascending: false });

      if (eventosError) throw eventosError;

      // Calcular saldo para cada evento
      const eventosComSaldo = await Promise.all(
        (eventosData || []).map(async (evento) => {
          const { data: transacoes } = await supabase
            .from("transacoes_eventos")
            .select("tipo_transacao, valor")
            .eq("evento_id", evento.id);

          const saldo = (transacoes || []).reduce((acc, t) => {
            return t.tipo_transacao === "Entrada" ? acc + Number(t.valor) : acc - Number(t.valor);
          }, 0);

          return { ...evento, saldo };
        })
      );

      setEventos(eventosComSaldo);
    } catch (error: any) {
      toast({
        title: "Erro ao carregar eventos",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!nomeEvento || !dataEvento) {
      toast({
        title: "Campos obrigatórios",
        description: "Preencha o nome e a data do evento",
        variant: "destructive",
      });
      return;
    }

    try {
      const { error } = await supabase.from("eventos").insert({
        nome_evento: nomeEvento,
        data_evento: dataEvento,
        status_evento: statusEvento,
      });

      if (error) throw error;

      toast({
        title: "Evento cadastrado",
        description: "Evento criado com sucesso",
      });

      setNomeEvento("");
      setDataEvento("");
      setStatusEvento("Em Andamento");
      fetchEventos();
    } catch (error: any) {
      toast({
        title: "Erro ao cadastrar evento",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleDeleteEvento = async () => {
    if (!eventoParaDeletar) return;

    try {
      // Deletar todas as transações do evento
      const { error: transacoesError } = await supabase
        .from("transacoes_eventos")
        .delete()
        .eq("evento_id", eventoParaDeletar.id);

      if (transacoesError) throw transacoesError;

      // Deletar o evento
      const { error: eventoError } = await supabase
        .from("eventos")
        .delete()
        .eq("id", eventoParaDeletar.id);

      if (eventoError) throw eventoError;

      toast({
        title: "Evento deletado",
        description: "Evento e todas as transações foram removidos com sucesso",
      });

      fetchEventos();
    } catch (error: any) {
      toast({
        title: "Erro ao deletar evento",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setShowDeleteDialog(false);
      setEventoParaDeletar(null);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto p-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Gestão Financeira de Eventos</h1>
          <p className="text-muted-foreground">
            Controle de entradas e saídas de Espetáculos e Recitais
          </p>
        </div>

        {/* Formulário de Cadastro */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              Cadastrar Novo Evento
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="grid gap-4 md:grid-cols-4">
              <div className="space-y-2">
                <Label htmlFor="nome">Nome do Evento *</Label>
                <Input
                  id="nome"
                  value={nomeEvento}
                  onChange={(e) => setNomeEvento(e.target.value)}
                  placeholder="Ex: Espetáculo 2025"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="data">Data do Evento *</Label>
                <Input
                  id="data"
                  type="date"
                  value={dataEvento}
                  onChange={(e) => setDataEvento(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select value={statusEvento} onValueChange={setStatusEvento}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Em Andamento">Em Andamento</SelectItem>
                    <SelectItem value="Finalizado">Finalizado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-end">
                <Button type="submit" className="w-full">
                  <Plus className="mr-2 h-4 w-4" />
                  Cadastrar
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Lista de Eventos */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {loading ? (
            <p className="text-muted-foreground">Carregando eventos...</p>
          ) : eventos.length === 0 ? (
            <p className="text-muted-foreground">Nenhum evento cadastrado</p>
          ) : (
            eventos.map((evento) => (
              <Card key={evento.id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span className="text-lg">{evento.nome_evento}</span>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-sm px-2 py-1 rounded ${
                          evento.status_evento === "Finalizado"
                            ? "bg-muted text-muted-foreground"
                            : "bg-primary/20 text-primary"
                        }`}
                      >
                        {evento.status_evento}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEventoParaDeletar(evento);
                          setShowDeleteDialog(true);
                        }}
                        className="hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardTitle>
                </CardHeader>
                <CardContent
                  className="space-y-3 cursor-pointer"
                  onClick={() => navigate(`/financeiro/eventos/${evento.id}`)}
                >
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="h-4 w-4" />
                    {format(new Date(evento.data_evento + "T00:00:00"), "dd 'de' MMMM 'de' yyyy", {
                      locale: ptBR,
                    })}
                  </div>
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-5 w-5 text-primary" />
                    <div>
                      <p className="text-xs text-muted-foreground">Saldo do Evento</p>
                      <p
                        className={`text-xl font-bold ${
                          (evento.saldo || 0) >= 0 ? "text-green-600" : "text-destructive"
                        }`}
                      >
                        R$ {(evento.saldo || 0).toFixed(2)}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* Dialog de Confirmação de Exclusão */}
        <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Tem certeza que deseja apagar este evento?</AlertDialogTitle>
              <AlertDialogDescription>
                Você está prestes a apagar o evento{" "}
                <strong className="text-foreground">{eventoParaDeletar?.nome_evento}</strong> e todas
                as suas transações financeiras associadas. Esta ação é irreversível e não poderá ser
                desfeita.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDeleteEvento}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Apagar Evento
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </main>
    </div>
  );
};

export default FinanceiroEventos;