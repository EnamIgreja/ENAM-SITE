import { useState, useEffect } from "react";
import { Plus, X, UserCheck } from "lucide-react";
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
import ProfessorManager from "./ProfessorManager";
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
  const [turmas, setTurmas] = useState<Array<{ id: string; nome: string; modalidade: string; professor_id: string | null; professores?: { nome_completo: string } }>>([]);
  const [professores, setProfessores] = useState<Array<{ id: string; nome_completo: string; modalidade: string }>>([]);
  const [novaTurma, setNovaTurma] = useState("");
  const [novaModalidade, setNovaModalidade] = useState("");
  const [professorId, setProfessorId] = useState("");
  const [loading, setLoading] = useState(false);
  const [showProfessorManager, setShowProfessorManager] = useState(false);

  useEffect(() => {
    if (open) {
      fetchTurmas();
      fetchProfessores();
    }
  }, [open]);

  const fetchTurmas = async () => {
    const { data, error } = await supabase
      .from("turmas")
      .select("*, professores(nome_completo)")
      .order("nome");

    if (error) {
      toast.error("Erro ao carregar turmas");
      return;
    }

    setTurmas(data || []);
  };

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

  const handleAddTurma = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!novaTurma.trim() || !novaModalidade || !professorId) {
      toast.error("Preencha todos os campos");
      return;
    }

    setLoading(true);
    const { error } = await supabase.from("turmas").insert({ 
      nome: novaTurma,
      modalidade: novaModalidade,
      professor_id: professorId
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
      setProfessorId("");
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
          <div className="flex justify-end">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowProfessorManager(true)}
            >
              <UserCheck className="h-4 w-4 mr-2" />
              Gerenciar Professores
            </Button>
          </div>
          <form onSubmit={handleAddTurma} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="novaModalidade">Modalidade</Label>
              <Select value={novaModalidade} onValueChange={(value) => {
                setNovaModalidade(value);
                setProfessorId("");
              }} required>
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
              <Label htmlFor="professorSelect">Professor</Label>
              <Select 
                value={professorId} 
                onValueChange={setProfessorId} 
                required
                disabled={!novaModalidade}
              >
                <SelectTrigger>
                  <SelectValue placeholder={novaModalidade ? "Selecione o professor" : "Selecione a modalidade primeiro"} />
                </SelectTrigger>
                <SelectContent>
                  {professores
                    .filter(prof => prof.modalidade === novaModalidade)
                    .map((prof) => (
                      <SelectItem key={prof.id} value={prof.id}>
                        {prof.nome_completo}
                      </SelectItem>
                    ))}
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
                <Badge key={turma.id} variant="secondary" className="pr-1 flex flex-col items-start gap-1 p-2">
                  <div className="flex items-center gap-1 w-full">
                    <span className="text-xs text-muted-foreground">[{turma.modalidade}]</span>
                    {turma.nome}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-4 w-4 ml-auto hover:bg-destructive/20"
                      onClick={() => handleDeleteTurma(turma.id)}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                  {turma.professores && (
                    <span className="text-xs text-muted-foreground">
                      Prof: {turma.professores.nome_completo}
                    </span>
                  )}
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
      <ProfessorManager open={showProfessorManager} onOpenChange={setShowProfessorManager} />
    </Dialog>
  );
};

export default TurmaManager;