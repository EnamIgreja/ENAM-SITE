import { useState, useEffect } from "react";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface ProfessorManagerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const ProfessorManager = ({ open, onOpenChange }: ProfessorManagerProps) => {
  const [professores, setProfessores] = useState<Array<{ id: string; nome_completo: string; telefone: string; modalidade: string }>>([]);
  const [nomeCompleto, setNomeCompleto] = useState("");
  const [telefone, setTelefone] = useState("");
  const [modalidade, setModalidade] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      fetchProfessores();
    }
  }, [open]);

  const fetchProfessores = async () => {
    const { data, error } = await supabase
      .from("professores")
      .select("*")
      .order("nome_completo");

    if (error) {
      toast.error("Erro ao carregar professores");
      return;
    }

    setProfessores(data || []);
  };

  const handleAddProfessor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nomeCompleto.trim() || !telefone.trim() || !modalidade) {
      toast.error("Preencha todos os campos");
      return;
    }

    setLoading(true);
    const { error } = await supabase.from("professores").insert({ 
      nome_completo: nomeCompleto,
      telefone: telefone,
      modalidade: modalidade 
    });

    if (error) {
      toast.error("Erro ao adicionar professor");
    } else {
      toast.success("Professor adicionado com sucesso!");
      setNomeCompleto("");
      setTelefone("");
      setModalidade("");
      fetchProfessores();
    }

    setLoading(false);
  };

  const handleDeleteProfessor = async (id: string) => {
    const { error } = await supabase.from("professores").delete().eq("id", id);

    if (error) {
      if (error.code === "23503") {
        toast.error("Não é possível deletar professores com turmas atribuídas");
      } else {
        toast.error("Erro ao deletar professor");
      }
    } else {
      toast.success("Professor deletado com sucesso!");
      fetchProfessores();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Gerenciar Professores</DialogTitle>
          <DialogDescription>
            Adicione ou remova professores da escola
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <form onSubmit={handleAddProfessor} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="nomeCompleto">Nome Completo</Label>
              <Input
                id="nomeCompleto"
                value={nomeCompleto}
                onChange={(e) => setNomeCompleto(e.target.value)}
                placeholder="Nome completo do professor"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="telefone">Telefone</Label>
              <Input
                id="telefone"
                value={telefone}
                onChange={(e) => setTelefone(e.target.value)}
                placeholder="Número de telefone"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="modalidadeProfessor">Modalidade que Leciona</Label>
              <Select value={modalidade} onValueChange={setModalidade} required>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione a modalidade" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Dança">Dança</SelectItem>
                  <SelectItem value="Taekwondo">Taekwondo</SelectItem>
                  <SelectItem value="Canto">Canto</SelectItem>
                  <SelectItem value="Instrumentos">Instrumentos</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" disabled={loading} className="w-full">
              <Plus className="h-4 w-4 mr-2" />
              Adicionar Professor
            </Button>
          </form>
          <div className="space-y-2">
            <Label>Professores Cadastrados</Label>
            <div className="flex flex-wrap gap-2 max-h-60 overflow-y-auto">
              {professores.map((prof) => (
                <Badge key={prof.id} variant="secondary" className="pr-1 flex items-center gap-1">
                  <div className="flex flex-col items-start">
                    <span>{prof.nome_completo}</span>
                    <span className="text-xs text-muted-foreground">{prof.modalidade} - {prof.telefone}</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-4 w-4 ml-2 hover:bg-destructive/20"
                    onClick={() => handleDeleteProfessor(prof.id)}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </Badge>
              ))}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Fechar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ProfessorManager;