import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface AlunoFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  alunoId?: string | null;
  onSuccess: () => void;
}

const AlunoForm = ({ open, onOpenChange, alunoId, onSuccess }: AlunoFormProps) => {
  const [nomeAluno, setNomeAluno] = useState("");
  const [nomeResponsavel, setNomeResponsavel] = useState("");
  const [telefoneWhatsapp, setTelefoneWhatsapp] = useState("");
  const [turmaId, setTurmaId] = useState("");
  const [maiorDeIdade, setMaiorDeIdade] = useState(false);
  const [turmas, setTurmas] = useState<Array<{ id: string; nome: string }>>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      fetchTurmas();
      if (alunoId) {
        fetchAluno();
      } else {
        resetForm();
      }
    }
  }, [open, alunoId]);

  const fetchTurmas = async () => {
    const { data, error } = await supabase
      .from("turmas")
      .select("*")
      .order("nome");

    if (error) {
      toast.error("Erro ao carregar turmas");
      return;
    }

    setTurmas(data || []);
  };

  const fetchAluno = async () => {
    if (!alunoId) return;

    const { data, error } = await supabase
      .from("alunos")
      .select("*")
      .eq("id", alunoId)
      .single();

    if (error) {
      toast.error("Erro ao carregar aluno");
      return;
    }

    if (data) {
      setNomeAluno(data.nome_aluno);
      setNomeResponsavel(data.nome_responsavel || "");
      setTelefoneWhatsapp(data.telefone_whatsapp || "");
      setTurmaId(data.turma_id);
      setMaiorDeIdade(data.maior_de_idade || false);
    }
  };

  const resetForm = () => {
    setNomeAluno("");
    setNomeResponsavel("");
    setTelefoneWhatsapp("");
    setTurmaId("");
    setMaiorDeIdade(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    if (!nomeAluno || !turmaId) {
      toast.error("Preencha todos os campos obrigatórios");
      setLoading(false);
      return;
    }

    if (!maiorDeIdade && !nomeResponsavel) {
      toast.error("Para menores de idade, o nome do responsável é obrigatório");
      setLoading(false);
      return;
    }

    if (!maiorDeIdade && !telefoneWhatsapp) {
      toast.error("O WhatsApp do responsável é obrigatório");
      setLoading(false);
      return;
    }

    const alunoData = {
      nome_aluno: nomeAluno,
      nome_responsavel: maiorDeIdade ? null : nomeResponsavel,
      telefone_whatsapp: maiorDeIdade ? null : telefoneWhatsapp,
      turma_id: turmaId,
      maior_de_idade: maiorDeIdade,
    };

    if (alunoId) {
      const { error } = await supabase
        .from("alunos")
        .update(alunoData)
        .eq("id", alunoId);

      if (error) {
        toast.error("Erro ao atualizar aluno");
      } else {
        toast.success("Aluno atualizado com sucesso!");
        onSuccess();
        onOpenChange(false);
      }
    } else {
      const { error } = await supabase.from("alunos").insert(alunoData);

      if (error) {
        toast.error("Erro ao cadastrar aluno");
      } else {
        toast.success("Aluno cadastrado com sucesso!");
        onSuccess();
        onOpenChange(false);
      }
    }

    setLoading(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {alunoId ? "Editar Aluno" : "Cadastrar Novo Aluno"}
          </DialogTitle>
          <DialogDescription>
            Preencha os dados do aluno e do responsável
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="nomeAluno">Nome Completo do Aluno</Label>
            <Input
              id="nomeAluno"
              value={nomeAluno}
              onChange={(e) => setNomeAluno(e.target.value)}
              placeholder="Digite o nome completo"
              required
            />
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox
              id="maiorDeIdade"
              checked={maiorDeIdade}
              onCheckedChange={(checked) => {
                setMaiorDeIdade(checked as boolean);
                if (checked) {
                  setNomeResponsavel("");
                }
              }}
            />
            <Label
              htmlFor="maiorDeIdade"
              className="text-sm font-normal cursor-pointer"
            >
              Aluno(a) é maior de idade
            </Label>
          </div>
          {!maiorDeIdade && (
            <>
              <div className="space-y-2">
                <Label htmlFor="nomeResponsavel">Nome Completo do Responsável</Label>
                <Input
                  id="nomeResponsavel"
                  value={nomeResponsavel}
                  onChange={(e) => setNomeResponsavel(e.target.value)}
                  placeholder="Digite o nome do responsável"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="telefoneWhatsapp">WhatsApp do Responsável</Label>
                <Input
                  id="telefoneWhatsapp"
                  value={telefoneWhatsapp}
                  onChange={(e) => setTelefoneWhatsapp(e.target.value)}
                  placeholder="(00) 00000-0000"
                  required
                />
              </div>
            </>
          )}
          <div className="space-y-2">
            <Label htmlFor="turma">Turma</Label>
            <Select value={turmaId} onValueChange={setTurmaId} required>
              <SelectTrigger>
                <SelectValue placeholder="Selecione uma turma" />
              </SelectTrigger>
              <SelectContent>
                {turmas.map((turma) => (
                  <SelectItem key={turma.id} value={turma.id}>
                    {turma.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={loading}>
              {loading ? "Salvando..." : alunoId ? "Atualizar" : "Cadastrar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AlunoForm;