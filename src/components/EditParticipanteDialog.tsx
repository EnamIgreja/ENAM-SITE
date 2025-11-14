import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Participante {
  id: string;
  metodo_pagamento: string;
  data_primeira_parcela: string | null;
  situacao_pagamento: string;
  valor_total_participacao: number;
  numero_parcelas: number;
}

interface EditParticipanteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  participante: Participante | null;
  onSuccess: () => void;
}

export function EditParticipanteDialog({
  open,
  onOpenChange,
  participante,
  onSuccess,
}: EditParticipanteDialogProps) {
  const { toast } = useToast();
  const [metodoPagamento, setMetodoPagamento] = useState("");
  const [dataPrimeiraParcela, setDataPrimeiraParcela] = useState("");
  const [situacaoPagamento, setSituacaoPagamento] = useState("");
  const [valorTotal, setValorTotal] = useState("");
  const [numeroParcelas, setNumeroParcelas] = useState("");

  useEffect(() => {
    if (participante) {
      setMetodoPagamento(participante.metodo_pagamento);
      setDataPrimeiraParcela(participante.data_primeira_parcela || "");
      setSituacaoPagamento(participante.situacao_pagamento);
      setValorTotal(participante.valor_total_participacao.toString());
      setNumeroParcelas(participante.numero_parcelas.toString());
    }
  }, [participante]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!participante) return;

    try {
      const { error } = await supabase
        .from("participantes_evento")
        .update({
          metodo_pagamento: metodoPagamento,
          data_primeira_parcela: dataPrimeiraParcela || null,
          situacao_pagamento: situacaoPagamento,
          valor_total_participacao: parseFloat(valorTotal),
          numero_parcelas: parseInt(numeroParcelas),
        })
        .eq("id", participante.id);

      if (error) throw error;

      toast({
        title: "Participante atualizado",
        description: "Os dados foram atualizados com sucesso",
      });

      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      toast({
        title: "Erro ao atualizar participante",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar Participante</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Situação *</Label>
            <Select value={situacaoPagamento} onValueChange={setSituacaoPagamento}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Participar">Participar</SelectItem>
                <SelectItem value="Desistiu">Desistiu</SelectItem>
                <SelectItem value="Pendente">Pendente</SelectItem>
                <SelectItem value="Confirmado">Confirmado</SelectItem>
              </SelectContent>
            </Select>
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

          <div className="space-y-2">
            <Label>Data da Primeira Parcela</Label>
            <Input
              type="date"
              value={dataPrimeiraParcela}
              onChange={(e) => setDataPrimeiraParcela(e.target.value)}
            />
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
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Número de Parcelas *</Label>
              <Input
                type="number"
                min="1"
                value={numeroParcelas}
                onChange={(e) => setNumeroParcelas(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="flex gap-2 justify-end">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit">Salvar Alterações</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
