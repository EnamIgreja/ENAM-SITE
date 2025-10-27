import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Upload, FileText } from "lucide-react";

interface UploadBoletoDialogProps {
  alunoId: string;
  alunoNome: string;
  mes: number;
  ano: number;
  modalidade?: string;
  onUploadSuccess: () => void;
}

const UploadBoletoDialog = ({
  alunoId,
  alunoNome,
  mes,
  ano,
  modalidade,
  onUploadSuccess,
}: UploadBoletoDialogProps) => {
  const getValorPorModalidade = (mod?: string) => {
    switch (mod) {
      case 'Taekwondo':
        return '80.00';
      case 'Dança':
        return '100.00';
      case 'Canto':
        return '100.00';
      default:
        return '100.00';
    }
  };
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [dataVencimento, setDataVencimento] = useState("");
  const [valor, setValor] = useState(getValorPorModalidade(modalidade));

  useEffect(() => {
    if (open) {
      setValor(getValorPorModalidade(modalidade));
    }
  }, [open, modalidade]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile && selectedFile.type === "application/pdf") {
      setFile(selectedFile);
    } else {
      toast.error("Por favor, selecione um arquivo PDF");
      e.target.value = "";
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!file || !dataVencimento) {
      toast.error("Preencha todos os campos");
      return;
    }

    // Validar se a data de vencimento está no mês de referência
    const dataVenc = new Date(dataVencimento);
    const mesVencimento = dataVenc.getMonth() + 1;
    const anoVencimento = dataVenc.getFullYear();
    
    if (mesVencimento !== mes || anoVencimento !== ano) {
      toast.error(`A data de vencimento deve ser em ${mes}/${ano}`);
      return;
    }

    setLoading(true);

    try {
      // 1. Upload do PDF para o storage
      const fileName = `${alunoId}_${ano}_${String(mes).padStart(2, "0")}_${Date.now()}.pdf`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("boletos-mensalidade")
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      // 2. Obter URL pública do arquivo
      const { data: urlData } = supabase.storage
        .from("boletos-mensalidade")
        .getPublicUrl(fileName);

      const boletoUrl = urlData.publicUrl;

      // 3. Verificar se já existe um pagamento para este aluno e mês
      const mesFormatado = `${ano}-${String(mes).padStart(2, "0")}-01`;
      const { data: pagamentoExistente } = await supabase
        .from("pagamentos")
        .select("id")
        .eq("aluno_id", alunoId)
        .eq("mes_referencia", mesFormatado)
        .maybeSingle();

      if (pagamentoExistente) {
        // Atualizar pagamento existente
        const { error: updateError } = await supabase
          .from("pagamentos")
          .update({
            data_vencimento: dataVencimento,
            boleto_url: boletoUrl,
            valor: parseFloat(valor),
          })
          .eq("id", pagamentoExistente.id);

        if (updateError) throw updateError;
      } else {
        // Criar novo pagamento
        const { error: insertError } = await supabase
          .from("pagamentos")
          .insert({
            aluno_id: alunoId,
            mes_referencia: mesFormatado,
            data_vencimento: dataVencimento,
            boleto_url: boletoUrl,
            valor: parseFloat(valor),
            status: "pendente",
          });

        if (insertError) throw insertError;
      }

      toast.success("Boleto enviado com sucesso!");
      setOpen(false);
      setFile(null);
      setDataVencimento("");
      setValor("100.00");
      onUploadSuccess();
    } catch (error: any) {
      console.error("Erro ao fazer upload:", error);
      toast.error(error.message || "Erro ao fazer upload do boleto");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
          <Upload className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Upload de Boleto - {alunoNome}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleUpload} className="space-y-4">
          <div>
            <Label htmlFor="file">Arquivo PDF do Boleto</Label>
            <div className="mt-2">
              <Input
                id="file"
                type="file"
                accept=".pdf"
                onChange={handleFileChange}
                required
              />
              {file && (
                <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                  <FileText className="h-4 w-4" />
                  <span>{file.name}</span>
                </div>
              )}
            </div>
          </div>

          <div>
            <Label htmlFor="vencimento">Data de Vencimento</Label>
            <Input
              id="vencimento"
              type="date"
              value={dataVencimento}
              onChange={(e) => setDataVencimento(e.target.value)}
              min={`${ano}-${String(mes).padStart(2, "0")}-01`}
              max={`${ano}-${String(mes).padStart(2, "0")}-${new Date(ano, mes, 0).getDate()}`}
              required
            />
            <p className="text-xs text-muted-foreground mt-1">
              Selecione uma data em {mes}/{ano}
            </p>
          </div>

          <div>
            <Label htmlFor="valor">Valor (R$)</Label>
            <Input
              id="valor"
              type="number"
              step="0.01"
              min="0"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              required
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={loading}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Enviando..." : "Enviar Boleto"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default UploadBoletoDialog;
