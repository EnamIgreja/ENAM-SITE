import { useState, useEffect } from "react";
import { Trash2, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import Header from "@/components/Header";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";

interface Responsavel {
  id: string;
  nome_completo: string;
  telefone: string;
  email: string | null;
  created_at: string;
}

const Responsaveis = () => {
  const { loading: authLoading } = useAuth();
  const [responsaveis, setResponsaveis] = useState<Responsavel[]>([]);
  const [filteredResponsaveis, setFilteredResponsaveis] = useState<Responsavel[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  
  // Dialog states
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [responsavelToDelete, setResponsavelToDelete] = useState<Responsavel | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  // Form states
  const [formNome, setFormNome] = useState("");
  const [formTelefone, setFormTelefone] = useState("");
  const [formEmail, setFormEmail] = useState("");

  useEffect(() => {
    if (!authLoading) {
      fetchResponsaveis();
    }
  }, [authLoading]);

  useEffect(() => {
    filterResponsaveis();
  }, [responsaveis, searchTerm]);

  const fetchResponsaveis = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("responsaveis")
        .select("*")
        .order("nome_completo");

      if (error) throw error;
      setResponsaveis(data || []);
    } catch (error) {
      console.error("Erro ao carregar responsáveis:", error);
      toast.error("Erro ao carregar responsáveis");
    } finally {
      setLoading(false);
    }
  };

  const filterResponsaveis = () => {
    let filtered = [...responsaveis];

    if (searchTerm) {
      filtered = filtered.filter((resp) =>
        resp.nome_completo.toLowerCase().includes(searchTerm.toLowerCase()) ||
        resp.telefone.includes(searchTerm)
      );
    }

    setFilteredResponsaveis(filtered);
  };

  const handleDelete = async (responsavel: Responsavel) => {
    setResponsavelToDelete(responsavel);
    
    // Verificar se há alunos vinculados
    try {
      const { data: alunos, error } = await supabase
        .from("alunos")
        .select("id, nome_aluno")
        .eq("responsavel_id", responsavel.id);

      if (error) throw error;

      if (alunos && alunos.length > 0) {
        toast.error(
          `ERRO: Não é possível apagar este Responsável, pois ele está vinculado a ${alunos.length} aluno(s). Remova a vinculação dos alunos primeiro.`,
          { duration: 5000 }
        );
        return;
      }

      // Se não houver alunos vinculados, mostrar dialog de confirmação
      setDeleteDialogOpen(true);
    } catch (error) {
      console.error("Erro ao verificar vínculos:", error);
      toast.error("Erro ao verificar vínculos do responsável");
    }
  };

  const confirmDelete = async () => {
    if (!responsavelToDelete) return;

    try {
      const { error } = await supabase
        .from("responsaveis")
        .delete()
        .eq("id", responsavelToDelete.id);

      if (error) throw error;

      toast.success("Responsável excluído com sucesso!");
      fetchResponsaveis();
      setDeleteDialogOpen(false);
      setResponsavelToDelete(null);
    } catch (error) {
      console.error("Erro ao excluir responsável:", error);
      toast.error("Erro ao excluir responsável");
    }
  };

  const handleOpenForm = (responsavel?: Responsavel) => {
    if (responsavel) {
      setEditingId(responsavel.id);
      setFormNome(responsavel.nome_completo);
      setFormTelefone(responsavel.telefone || "");
      setFormEmail(responsavel.email || "");
    } else {
      setEditingId(null);
      setFormNome("");
      setFormTelefone("");
      setFormEmail("");
    }
    setFormOpen(true);
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formNome.trim()) {
      toast.error("Nome é obrigatório");
      return;
    }

    try {
      const data = {
        nome_completo: formNome,
        telefone: formTelefone,
        email: formEmail || null,
      };

      if (editingId) {
        const { error } = await supabase
          .from("responsaveis")
          .update(data)
          .eq("id", editingId);

        if (error) throw error;
        toast.success("Responsável atualizado com sucesso!");
      } else {
        const { error } = await supabase
          .from("responsaveis")
          .insert(data);

        if (error) throw error;
        toast.success("Responsável cadastrado com sucesso!");
      }

      fetchResponsaveis();
      setFormOpen(false);
    } catch (error) {
      console.error("Erro ao salvar responsável:", error);
      toast.error("Erro ao salvar responsável");
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <p className="text-center">Carregando...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      <Header />
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">Gestão de Responsáveis</h1>
              <p className="text-muted-foreground mt-2">
                {filteredResponsaveis.length} responsável(is) cadastrado(s)
              </p>
            </div>
            <Button onClick={() => handleOpenForm()}>
              <Plus className="mr-2 h-4 w-4" />
              Novo Responsável
            </Button>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nome ou telefone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredResponsaveis.map((responsavel) => (
              <Card key={responsavel.id} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <CardTitle className="text-lg">{responsavel.nome_completo}</CardTitle>
                  <CardDescription>
                    {responsavel.telefone}
                    {responsavel.email && (
                      <span className="block text-xs mt-1">{responsavel.email}</span>
                    )}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => handleOpenForm(responsavel)}
                    >
                      Editar
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDelete(responsavel)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {filteredResponsaveis.length === 0 && (
            <Card>
              <CardContent className="py-12 text-center text-muted-foreground">
                Nenhum responsável encontrado
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Dialog de Confirmação de Exclusão */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar Exclusão</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja apagar o Responsável{" "}
              <strong>{responsavelToDelete?.nome_completo}</strong>? Esta ação é
              irreversível.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Confirmar Exclusão
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Dialog de Formulário */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Editar Responsável" : "Novo Responsável"}
            </DialogTitle>
            <DialogDescription>
              Preencha os dados do responsável
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitForm} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="nome">Nome Completo *</Label>
              <Input
                id="nome"
                value={formNome}
                onChange={(e) => setFormNome(e.target.value)}
                placeholder="Digite o nome completo"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="telefone">Telefone</Label>
              <Input
                id="telefone"
                value={formTelefone}
                onChange={(e) => setFormTelefone(e.target.value)}
                placeholder="(00) 00000-0000"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                type="email"
                value={formEmail}
                onChange={(e) => setFormEmail(e.target.value)}
                placeholder="email@exemplo.com"
              />
            </div>
            <DialogFooter>
              <Button type="submit">
                {editingId ? "Atualizar" : "Cadastrar"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Responsaveis;
