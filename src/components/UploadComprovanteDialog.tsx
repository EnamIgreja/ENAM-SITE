import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { Upload } from "lucide-react";

interface UploadComprovanteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  alunoId: string;
  mesReferencia: string;
  onUploadComplete: () => void;
  pagamentoId?: string;
}

export function UploadComprovanteDialog({
  open,
  onOpenChange,
  alunoId,
  mesReferencia,
  onUploadComplete,
  pagamentoId,
}: UploadComprovanteDialogProps) {
  const [uploading, setUploading] = useState(false);
  const [dataPagamento, setDataPagamento] = useState("");
  const [valorPago, setValorPago] = useState("");
  const [nomePagador, setNomePagador] = useState("");

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!dataPagamento || !valorPago || !nomePagador) {
      toast({
        variant: "destructive",
        title: "Erro",
        description: "Preencha todos os campos antes de fazer o upload",
      });
      return;
    }

    try {
      setUploading(true);

      const fileExt = file.name.split(".").pop();
      const fileName = `${alunoId}_${mesReferencia}_comprovante_${Date.now()}.${fileExt}`;
      const filePath = `${fileName}`;

      const { error: uploadError, data } = await supabase.storage
        .from("boletos-mensalidade")
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from("boletos-mensalidade")
        .getPublicUrl(filePath);

      const comprovanteUrl = urlData.publicUrl;

      if (pagamentoId) {
        const { error: updateError } = await supabase
          .from("pagamentos")
          .update({
            comprovante_url: comprovanteUrl,
            data_pagamento: dataPagamento,
            valor_pago: parseFloat(valorPago),
            nome_pagador: nomePagador,
          })
          .eq("id", pagamentoId);

        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase.from("pagamentos").insert({
          aluno_id: alunoId,
          mes_referencia: mesReferencia,
          status: "pago",
          comprovante_url: comprovanteUrl,
          data_pagamento: dataPagamento,
          valor_pago: parseFloat(valorPago),
          nome_pagador: nomePagador,
          valor: parseFloat(valorPago),
        });

        if (insertError) throw insertError;
      }

      toast({
        title: "Sucesso",
        description: "Comprovante enviado com sucesso!",
      });

      onUploadComplete();
      onOpenChange(false);
      setDataPagamento("");
      setValorPago("");
      setNomePagador("");
    } catch (error: any) {
      console.error("Erro ao fazer upload:", error);
      toast({
        variant: "destructive",
        title: "Erro ao fazer upload",
        description: error.message,
      });
    } finally {
      setUploading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Anexar Comprovante de Pagamento</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="data-pagamento">Data do Pagamento</Label>
            <Input
              id="data-pagamento"
              type="date"
              value={dataPagamento}
              onChange={(e) => setDataPagamento(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="valor-pago">Valor Pago (R$)</Label>
            <Input
              id="valor-pago"
              type="number"
              step="0.01"
              value={valorPago}
              onChange={(e) => setValorPago(e.target.value)}
              placeholder="0,00"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="nome-pagador">Nome do Pagador</Label>
            <Input
              id="nome-pagador"
              type="text"
              value={nomePagador}
              onChange={(e) => setNomePagador(e.target.value)}
              placeholder="Nome completo"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="comprovante">Arquivo do Comprovante</Label>
            <div className="flex items-center gap-2">
              <Input
                id="comprovante"
                type="file"
                accept="image/*,application/pdf"
                onChange={handleUpload}
                disabled={uploading || !dataPagamento || !valorPago || !nomePagador}
                className="cursor-pointer"
              />
              {uploading && (
                <Upload className="h-5 w-5 animate-pulse text-primary" />
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              Aceita imagens e PDF
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
