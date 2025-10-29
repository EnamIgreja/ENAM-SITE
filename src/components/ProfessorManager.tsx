import { useState, useEffect } from "react";
import { Plus, X, Edit } from "lucide-react";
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
  const [professores, setProfessores] = useState<Array<{ id: string; nome_completo: string; telefone: string; modalidade: string; user_id: string | null }>>([]);
  const [nomeCompleto, setNomeCompleto] = useState("");
  const [telefone, setTelefone] = useState("");
  const [modalidade, setModalidade] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [loading, setLoading] = useState(false);
  const [editingProfessor, setEditingProfessor] = useState<string | null>(null);
  const [editEmail, setEditEmail] = useState("");
  const [editSenha, setEditSenha] = useState("");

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
    if (!nomeCompleto.trim() || !telefone.trim() || !modalidade || !email.trim() || !senha.trim()) {
      toast.error("Preencha todos os campos");
      return;
    }

    if (senha.length < 6) {
      toast.error("A senha deve ter no mínimo 6 caracteres");
      return;
    }

    setLoading(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-professor-user`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session?.access_token}`,
          },
          body: JSON.stringify({
            email,
            password: senha,
            nome_completo: nomeCompleto,
            telefone,
            modalidade
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        toast.error(result.error || "Erro ao adicionar professor");
      } else {
        toast.success("Professor e usuário criados com sucesso!");
        setNomeCompleto("");
        setTelefone("");
        setModalidade("");
        setEmail("");
        setSenha("");
        fetchProfessores();
      }
    } catch (error: any) {
      toast.error("Erro ao adicionar professor: " + error.message);
    } finally {
      setLoading(false);
    }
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

  const handleUpdateCredentials = async (professorId: string) => {
    if (!editEmail.trim() && !editSenha.trim()) {
      toast.error("Preencha email ou senha para atualizar");
      return;
    }

    if (editSenha && editSenha.length < 6) {
      toast.error("A senha deve ter no mínimo 6 caracteres");
      return;
    }

    setLoading(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/update-professor-credentials`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session?.access_token}`,
          },
          body: JSON.stringify({
            professor_id: professorId,
            email: editEmail.trim() || undefined,
            password: editSenha.trim() || undefined
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        toast.error(result.error || "Erro ao atualizar credenciais");
      } else {
        toast.success("Credenciais atualizadas com sucesso!");
        setEditingProfessor(null);
        setEditEmail("");
        setEditSenha("");
        fetchProfessores();
      }
    } catch (error: any) {
      toast.error("Erro ao atualizar credenciais: " + error.message);
    } finally {
      setLoading(false);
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
            <div className="space-y-2">
              <Label htmlFor="email">Email (Login)</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@exemplo.com"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="senha">Senha</Label>
              <Input
                id="senha"
                type="password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder="Senha de acesso (mínimo 6 caracteres)"
                required
                minLength={6}
              />
            </div>
            <Button type="submit" disabled={loading} className="w-full">
              <Plus className="h-4 w-4 mr-2" />
              Adicionar Professor
            </Button>
          </form>
          <div className="space-y-2">
            <Label>Professores Cadastrados</Label>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {professores.map((prof) => (
                <div key={prof.id} className="border rounded-lg p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <p className="font-medium">{prof.nome_completo}</p>
                      <p className="text-xs text-muted-foreground">
                        {prof.modalidade} - {prof.telefone}
                        {prof.user_id && " ✓ Login configurado"}
                      </p>
                    </div>
                    <div className="flex gap-1">
                      {prof.user_id && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => {
                            setEditingProfessor(prof.id);
                            setEditEmail("");
                            setEditSenha("");
                          }}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 hover:bg-destructive/20"
                        onClick={() => handleDeleteProfessor(prof.id)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  
                  {editingProfessor === prof.id && (
                    <div className="space-y-2 pt-2 border-t">
                      <div className="space-y-1">
                        <Label htmlFor={`edit-email-${prof.id}`} className="text-xs">
                          Novo Email (deixe vazio para manter)
                        </Label>
                        <Input
                          id={`edit-email-${prof.id}`}
                          type="email"
                          value={editEmail}
                          onChange={(e) => setEditEmail(e.target.value)}
                          placeholder="novo@email.com"
                          className="h-8"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor={`edit-senha-${prof.id}`} className="text-xs">
                          Nova Senha (deixe vazio para manter)
                        </Label>
                        <Input
                          id={`edit-senha-${prof.id}`}
                          type="password"
                          value={editSenha}
                          onChange={(e) => setEditSenha(e.target.value)}
                          placeholder="Nova senha"
                          className="h-8"
                        />
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => handleUpdateCredentials(prof.id)}
                          disabled={loading}
                          className="flex-1"
                        >
                          Salvar
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setEditingProfessor(null);
                            setEditEmail("");
                            setEditSenha("");
                          }}
                          className="flex-1"
                        >
                          Cancelar
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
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