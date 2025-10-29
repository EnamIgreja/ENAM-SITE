import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";

interface ConfirmacaoBaixaDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  valorOriginal: number;
  modalidade?: string;
  onConfirm: (valorRecebido: number, dataRecebimento: string) => Promise<void>;
}

export function ConfirmacaoBaixaDialog({
  open,
  onOpenChange,
  valorOriginal,
  modalidade,
  onConfirm,
}: ConfirmacaoBaixaDialogProps) {
  const getValorPorModalidade = (mod?: string) => {
    switch (mod) {
      case 'Taekwondo':
        return 80;
      case 'Dança':
        return 100;
      case 'Canto':
        return 100;
      default:
        return 100;
    }
  };
  const [valorRecebido, setValorRecebido] = useState(valorOriginal);
  const [dataRecebimento, setDataRecebimento] = useState("");
  const [loading, setLoading] = useState(false);

  // Atualizar valor quando o dialog abrir ou valor original mudar
  useEffect(() => {
    if (open) {
      const valorPadrao = getValorPorModalidade(modalidade);
      setValorRecebido(valorPadrao);
      // Definir data atual como padrão
      const hoje = new Date();
      const dataFormatada = hoje.toISOString().split('T')[0];
      setDataRecebimento(dataFormatada);
    }
  }, [open, modalidade]);

  const handleConfirm = async () => {
    if (!dataRecebimento || valorRecebido <= 0) {
      return;
    }

    setLoading(true);
    try {
      await onConfirm(valorRecebido, dataRecebimento);
      onOpenChange(false);
    } catch (error) {
      console.error("Erro ao confirmar baixa:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Confirmar Baixa de Pagamento</DialogTitle>
          <DialogDescription>
            Informe o valor recebido e a data do recebimento para registrar a entrada no Livro Caixa.
          </DialogDescription>
        </DialogHeader>
        
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="valor-recebido">
              Valor Recebido <span className="text-destructive">*</span>
            </Label>
            <Input
              id="valor-recebido"
              type="number"
              step="0.01"
              min="0"
              value={valorRecebido}
              onChange={(e) => setValorRecebido(parseFloat(e.target.value) || 0)}
              placeholder="Ex: 100.00"
              autoFocus={false}
            />
            <p className="text-xs text-muted-foreground">
              Valor com eventuais multas e juros já aplicados
            </p>
          </div>
          
          <div className="grid gap-2">
            <Label htmlFor="data-recebimento">
              Data do Recebimento <span className="text-destructive">*</span>
            </Label>
            <Input
              id="data-recebimento"
              type="date"
              value={dataRecebimento}
              onChange={(e) => setDataRecebimento(e.target.value)}
              autoFocus={false}
            />
            <p className="text-xs text-muted-foreground">
              Data em que o pagamento foi compensado
            </p>
          </div>
        </div>
        
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={loading}
          >
            Cancelar
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={loading || !dataRecebimento || valorRecebido <= 0}
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Confirmar Baixa
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
