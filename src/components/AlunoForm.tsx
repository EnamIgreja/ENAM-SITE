import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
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
  const [telefoneCelular, setTelefoneCelular] = useState("");
  const [modalidade, setModalidade] = useState("");
  const [turmaId, setTurmaId] = useState("");
  const [maiorDeIdade, setMaiorDeIdade] = useState(false);
  const [dataMatricula, setDataMatricula] = useState<Date | undefined>(new Date());
  const [turmas, setTurmas] = useState<Array<{ id: string; nome: string; modalidade: string }>>([]);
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

  const fetchTurmas = async (modalidadeFiltro?: string) => {
    let query = supabase
      .from("turmas")
      .select("*")
      .order("nome");

    if (modalidadeFiltro) {
      query = query.eq("modalidade", modalidadeFiltro);
    }

    const { data, error } = await query;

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
      setTelefoneCelular(data.telefone_celular || "");
      setTurmaId(data.turma_id);
      setMaiorDeIdade(data.maior_de_idade || false);
      setDataMatricula(data.data_matricula ? new Date(data.data_matricula) : new Date());
      
      // Buscar modalidade da turma
      const { data: turmaData } = await supabase
        .from("turmas")
        .select("modalidade")
        .eq("id", data.turma_id)
        .single();
      
      if (turmaData) {
        setModalidade(turmaData.modalidade);
        fetchTurmas(turmaData.modalidade);
      }
    }
  };

  const resetForm = () => {
    setNomeAluno("");
    setNomeResponsavel("");
    setTelefoneCelular("");
    setModalidade("");
    setTurmaId("");
    setMaiorDeIdade(false);
    setDataMatricula(new Date());
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    if (!nomeAluno || !turmaId || !telefoneCelular || !modalidade) {
      toast.error("Preencha todos os campos obrigatórios");
      setLoading(false);
      return;
    }

    if (!maiorDeIdade && !nomeResponsavel) {
      toast.error("Para menores de idade, o nome do responsável é obrigatório");
      setLoading(false);
      return;
    }

    const alunoData = {
      nome_aluno: nomeAluno,
      nome_responsavel: maiorDeIdade ? null : nomeResponsavel,
      telefone_celular: telefoneCelular,
      turma_id: turmaId,
      maior_de_idade: maiorDeIdade,
      data_matricula: dataMatricula ? format(dataMatricula, "yyyy-MM-dd") : format(new Date(), "yyyy-MM-dd"),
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
          )}

          <div className="space-y-2">
            <Label htmlFor="telefoneCelular">
              {maiorDeIdade ? "Celular do Aluno" : "Celular do Responsável"}
            </Label>
            <Input
              id="telefoneCelular"
              value={telefoneCelular}
              onChange={(e) => setTelefoneCelular(e.target.value)}
              placeholder="(00) 00000-0000"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="modalidade">Modalidade</Label>
            <Select 
              value={modalidade} 
              onValueChange={(value) => {
                setModalidade(value);
                setTurmaId("");
                fetchTurmas(value);
              }} 
              required
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione a modalidade" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Dança">Dança</SelectItem>
                <SelectItem value="Taekwondo">Taekwondo</SelectItem>
                <SelectItem value="Canto">Canto</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="turma">Turma</Label>
            <Select 
              value={turmaId} 
              onValueChange={setTurmaId} 
              required
              disabled={!modalidade}
            >
              <SelectTrigger>
                <SelectValue placeholder={modalidade ? "Selecione uma turma" : "Primeiro selecione a modalidade"} />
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

          <div className="space-y-2">
            <Label htmlFor="dataMatricula">Data de Matrícula</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !dataMatricula && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {dataMatricula ? format(dataMatricula, "dd/MM/yyyy") : <span>Selecione a data</span>}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={dataMatricula}
                  onSelect={setDataMatricula}
                  initialFocus
                  className={cn("p-3 pointer-events-auto")}
                />
              </PopoverContent>
            </Popover>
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