import { useState, useEffect } from "react";
import { Plus, Search, Settings, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import Header from "@/components/Header";
import AlunoCard from "@/components/AlunoCard";
import AlunoForm from "@/components/AlunoForm";
import TurmaManager from "@/components/TurmaManager";
import DashboardStats from "@/components/DashboardStats";
import RematriculaAlert from "@/components/RematriculaAlert";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";

const Index = () => {
  const { loading: authLoading } = useAuth();
  const [alunos, setAlunos] = useState<any[]>([]);
  const [filteredAlunos, setFilteredAlunos] = useState<any[]>([]);
  const [turmas, setTurmas] = useState<Array<{ id: string; nome: string; modalidade: string }>>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [turmaFilter, setTurmaFilter] = useState("all");
  const [modalidadeFilter, setModalidadeFilter] = useState("all");
  const [showInactive, setShowInactive] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [turmaManagerOpen, setTurmaManagerOpen] = useState(false);
  const [editingAlunoId, setEditingAlunoId] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [alunoToDelete, setAlunoToDelete] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAlunos();
    fetchTurmas();
  }, []);

  useEffect(() => {
    filterAlunos();
  }, [alunos, searchTerm, turmaFilter, modalidadeFilter, showInactive]);

  const fetchAlunos = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("alunos")
      .select(`
        *,
        turma:turmas(nome, modalidade, professores(nome_completo)),
        responsavel:responsaveis(nome_completo, telefone)
      `)
      .order("nome_aluno");

    if (error) {
      toast.error("Erro ao carregar alunos");
    } else {
      setAlunos(data || []);
    }
    setLoading(false);
  };

  const fetchTurmas = async () => {
    const { data, error } = await supabase
      .from("turmas")
      .select("*")
      .order("nome");

    if (error) {
      toast.error("Erro ao carregar turmas");
    } else {
      setTurmas(data || []);
    }
  };

  const filterAlunos = () => {
    let filtered = [...alunos];

    // Filtrar por status ativo/inativo
    if (!showInactive) {
      filtered = filtered.filter((aluno) => aluno.is_active !== false);
    }

    if (searchTerm) {
      filtered = filtered.filter(
        (aluno) =>
          aluno.nome_aluno.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (aluno.nome_responsavel && aluno.nome_responsavel.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    if (modalidadeFilter !== "all") {
      filtered = filtered.filter((aluno) => aluno.turma?.modalidade === modalidadeFilter);
    }

    if (turmaFilter !== "all") {
      filtered = filtered.filter((aluno) => aluno.turma_id === turmaFilter);
    }

    setFilteredAlunos(filtered);
  };

  const handleEdit = (id: string) => {
    setEditingAlunoId(id);
    setFormOpen(true);
  };

  const handleDelete = (id: string) => {
    setAlunoToDelete(id);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!alunoToDelete) return;

    const { error } = await supabase.from("alunos").delete().eq("id", alunoToDelete);

    if (error) {
      toast.error("Erro ao deletar aluno");
    } else {
      toast.success("Aluno deletado com sucesso!");
      fetchAlunos();
    }

    setDeleteDialogOpen(false);
    setAlunoToDelete(null);
  };

  const handleNewAluno = () => {
    setEditingAlunoId(null);
    setFormOpen(true);
  };

  const handleFormSuccess = () => {
    fetchAlunos();
  };

  const alunosPorResponsavel = filteredAlunos.reduce((acc, aluno) => {
    const resp = aluno.nome_responsavel || "Maior de Idade (sem responsável)";
    if (!acc[resp]) acc[resp] = [];
    acc[resp].push(aluno);
    return acc;
  }, {} as Record<string, any[]>);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      <Header />

      <main className="container mx-auto px-4 py-8">
        <DashboardStats />
        
        <div className="mb-8">
          <RematriculaAlert onEditAluno={handleEdit} />
        </div>
        
        <div className="mb-8 space-y-4">
          <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
            <div>
              <h2 className="text-3xl font-bold bg-gradient-to-r from-primary to-primary bg-clip-text text-transparent">
                Gestão de Alunos
              </h2>
              <p className="text-muted-foreground mt-1">
                {filteredAlunos.length} aluno{filteredAlunos.length !== 1 ? "s" : ""} {showInactive ? "(incluindo inativos)" : "ativo" + (filteredAlunos.length !== 1 ? "s" : "")}
              </p>
            </div>
            <div className="flex gap-2 w-full md:w-auto">
              <Button onClick={handleNewAluno} className="flex-1 md:flex-initial">
                <Plus className="h-4 w-4 mr-2" />
                Novo Aluno
              </Button>
              <Button
                variant="outline"
                onClick={() => setTurmaManagerOpen(true)}
                className="flex-1 md:flex-initial"
              >
                <Settings className="h-4 w-4 mr-2" />
                Turmas
              </Button>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por aluno ou responsável..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            <Select value={modalidadeFilter} onValueChange={setModalidadeFilter}>
              <SelectTrigger className="w-full md:w-48">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Modalidade" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as Modalidades</SelectItem>
                <SelectItem value="Dança">Dança</SelectItem>
                <SelectItem value="Taekwondo">Taekwondo</SelectItem>
                <SelectItem value="Canto">Canto</SelectItem>
                <SelectItem value="Instrumentos">Instrumentos</SelectItem>
              </SelectContent>
            </Select>
            <Select value={turmaFilter} onValueChange={setTurmaFilter}>
              <SelectTrigger className="w-full md:w-48">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Turma" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as Turmas</SelectItem>
                {turmas
                  .filter(t => modalidadeFilter === "all" || t.modalidade === modalidadeFilter)
                  .map((turma) => (
                    <SelectItem key={turma.id} value={turma.id}>
                      {turma.nome}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                id="showInactive"
                checked={showInactive}
                onCheckedChange={(checked) => setShowInactive(checked as boolean)}
              />
              <Label
                htmlFor="showInactive"
                className="text-sm font-normal cursor-pointer"
              >
                Mostrar alunos inativos
              </Label>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Carregando alunos...</p>
          </div>
        ) : filteredAlunos.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">
              {searchTerm || turmaFilter !== "all"
                ? "Nenhum aluno encontrado com os filtros aplicados"
                : "Nenhum aluno cadastrado ainda"}
            </p>
          </div>
        ) : (
          <div className="space-y-8">
            {Object.entries(alunosPorResponsavel).map(([responsavel, alunosResp]) => {
              const alunos = alunosResp as any[];
              return (
                <div key={responsavel} className="space-y-4">
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-semibold">Responsável: {responsavel}</h3>
                    <span className="text-sm text-muted-foreground">
                      ({alunos.length} aluno{alunos.length !== 1 ? "s" : ""})
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {alunos.map((aluno) => (
                    <AlunoCard
                      key={aluno.id}
                      aluno={aluno}
                      onEdit={handleEdit}
                      onDelete={handleDelete}
                    />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <AlunoForm
        open={formOpen}
        onOpenChange={setFormOpen}
        alunoId={editingAlunoId}
        onSuccess={handleFormSuccess}
      />

      <TurmaManager open={turmaManagerOpen} onOpenChange={setTurmaManagerOpen} />

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja deletar este aluno? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>Deletar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Index;