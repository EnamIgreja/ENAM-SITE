import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface Parcela {
  id: string;
  numero_parcela: number;
  data_vencimento: string;
  valor_parcela: number;
  status_pagamento: string;
  data_pagamento: string | null;
}

interface ParcelasDetalhesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  participanteId: string | null;
  alunoNome: string;
}

export function ParcelasDetalhesDialog({ 
  open, 
  onOpenChange, 
  participanteId,
  alunoNome 
}: ParcelasDetalhesDialogProps) {
  const [parcelas, setParcelas] = useState<Parcela[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open && participanteId) {
      fetchParcelas();
    }
  }, [open, participanteId]);

  const fetchParcelas = async () => {
    if (!participanteId) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("historico_parcelas_evento")
        .select("*")
        .eq("participante_id", participanteId)
        .order("numero_parcela");

      if (error) throw error;
      setParcelas(data || []);
    } catch (error) {
      console.error("Erro ao carregar parcelas:", error);
    } finally {
      setLoading(false);
    }
  };

  const totalParcelas = parcelas.length;
  const parcelasPagas = parcelas.filter(p => p.status_pagamento === "pago").length;
  const totalPago = parcelas
    .filter(p => p.status_pagamento === "pago")
    .reduce((sum, p) => sum + Number(p.valor_parcela), 0);
  const totalPendente = parcelas
    .filter(p => p.status_pagamento === "pendente")
    .reduce((sum, p) => sum + Number(p.valor_parcela), 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Detalhes das Parcelas - {alunoNome}</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <div className="p-3 bg-muted rounded-lg">
              <p className="text-sm text-muted-foreground">Total de Parcelas</p>
              <p className="text-2xl font-bold">{totalParcelas}</p>
            </div>
            <div className="p-3 bg-green-50 dark:bg-green-950/20 rounded-lg">
              <p className="text-sm text-muted-foreground">Pagas</p>
              <p className="text-2xl font-bold text-green-600">{parcelasPagas}</p>
              <p className="text-xs text-muted-foreground">R$ {totalPago.toFixed(2)}</p>
            </div>
            <div className="p-3 bg-orange-50 dark:bg-orange-950/20 rounded-lg">
              <p className="text-sm text-muted-foreground">Pendentes</p>
              <p className="text-2xl font-bold text-orange-600">{totalParcelas - parcelasPagas}</p>
              <p className="text-xs text-muted-foreground">R$ {totalPendente.toFixed(2)}</p>
            </div>
          </div>

          {loading ? (
            <p className="text-center text-muted-foreground py-8">Carregando parcelas...</p>
          ) : parcelas.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">Nenhuma parcela encontrada</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Parcela</TableHead>
                    <TableHead>Vencimento</TableHead>
                    <TableHead>Valor</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Data Pagamento</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {parcelas.map((parcela) => (
                    <TableRow key={parcela.id}>
                      <TableCell className="font-medium">
                        {parcela.numero_parcela}/{totalParcelas}
                      </TableCell>
                      <TableCell>
                        {format(new Date(parcela.data_vencimento + "T00:00:00"), "dd/MM/yyyy")}
                      </TableCell>
                      <TableCell>R$ {Number(parcela.valor_parcela).toFixed(2)}</TableCell>
                      <TableCell>
                        <Badge 
                          variant={parcela.status_pagamento === "pago" ? "default" : "secondary"}
                          className={parcela.status_pagamento === "pago" ? "bg-green-600" : "bg-orange-500"}
                        >
                          {parcela.status_pagamento === "pago" ? "Pago" : "Pendente"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {parcela.data_pagamento 
                          ? format(new Date(parcela.data_pagamento + "T00:00:00"), "dd/MM/yyyy")
                          : "-"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
