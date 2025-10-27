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

interface TurmaManagerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const TurmaManager = ({ open, onOpenChange }: TurmaManagerProps) => {
  const [turmas, setTurmas] = useState<Array<{ id: string; nome: string; modalidade: string }>>([]);
  const [novaTurma, setNovaTurma] = useState("");
  const [novaModalidade, setNovaModalidade] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      fetchTurmas();
    }
  }, [open]);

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

  const handleAddTurma = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!novaTurma.trim() || !novaModalidade) {
      toast.error("Preencha o nome e a modalidade da turma");
      return;
    }

    setLoading(true);
    const { error } = await supabase.from("turmas").insert({ 
      nome: novaTurma,
      modalidade: novaModalidade 
    });

    if (error) {
      if (error.code === "23505") {
        toast.error("Esta turma já existe");
      } else {
        toast.error("Erro ao adicionar turma");
      }
    } else {
      toast.success("Turma adicionada com sucesso!");
      setNovaTurma("");
      setNovaModalidade("");
      fetchTurmas();
    }

    setLoading(false);
  };

  const handleDeleteTurma = async (id: string) => {
    const { error } = await supabase.from("turmas").delete().eq("id", id);

    if (error) {
      if (error.code === "23503") {
        toast.error("Não é possível deletar turmas com alunos cadastrados");
      } else {
        toast.error("Erro ao deletar turma");
      }
    } else {
      toast.success("Turma deletada com sucesso!");
      fetchTurmas();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Gerenciar Turmas</DialogTitle>
          <DialogDescription>
            Adicione ou remova turmas da escola
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <form onSubmit={handleAddTurma} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="novaModalidade">Modalidade</Label>
              <Select value={novaModalidade} onValueChange={setNovaModalidade} required>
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
            <div className="space-y-2">
              <Label htmlFor="novaTurma">Nome da Turma</Label>
              <div className="flex gap-2">
                <Input
                  id="novaTurma"
                  value={novaTurma}
                  onChange={(e) => setNovaTurma(e.target.value)}
                  placeholder="Nome da turma"
                  required
                />
                <Button type="submit" disabled={loading} size="icon">
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </form>
          <div className="space-y-2">
            <Label>Turmas Cadastradas</Label>
            <div className="flex flex-wrap gap-2 max-h-60 overflow-y-auto">
              {turmas.map((turma) => (
                <Badge key={turma.id} variant="secondary" className="pr-1 flex items-center gap-1">
                  <span className="text-xs text-muted-foreground">[{turma.modalidade}]</span>
                  {turma.nome}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-4 w-4 ml-2 hover:bg-destructive/20"
                    onClick={() => handleDeleteTurma(turma.id)}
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

export default TurmaManager;