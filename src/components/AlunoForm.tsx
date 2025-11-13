import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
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
  const [bolsista, setBolsista] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [dataContrato, setDataContrato] = useState<Date | undefined>(undefined);
  const [turmas, setTurmas] = useState<Array<{ id: string; nome: string; modalidade: string }>>([]);
  const [responsaveis, setResponsaveis] = useState<Array<{ id: string; nome_completo: string }>>([]);
  const [responsavelId, setResponsavelId] = useState("");
  const [loading, setLoading] = useState(false);
  const [showQuickRegister, setShowQuickRegister] = useState(false);
  const [quickNome, setQuickNome] = useState("");
  const [quickCelular, setQuickCelular] = useState("");

  useEffect(() => {
    if (open) {
      fetchTurmas();
      fetchResponsaveis();
      if (alunoId) {
        fetchAluno();
      } else {
        resetForm();
      }
    }
  }, [open, alunoId]);

  const fetchResponsaveis = async () => {
    try {
      const { data, error } = await supabase
        .from("responsaveis")
        .select("id, nome_completo")
        .order("nome_completo");

      if (error) throw error;
      setResponsaveis(data || []);
    } catch (error) {
      toast.error("Erro ao carregar responsáveis");
    }
  };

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
      setResponsavelId(data.responsavel_id || "");
      setTelefoneCelular(data.telefone_celular || "");
      setTurmaId(data.turma_id);
      setMaiorDeIdade(data.maior_de_idade || false);
      setBolsista(data.bolsista || false);
      setIsActive(data.is_active !== undefined ? data.is_active : true);
      setDataContrato(data.data_contrato ? new Date(data.data_contrato) : undefined);
      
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
    setResponsavelId("");
    setTelefoneCelular("");
    setModalidade("");
    setTurmaId("");
    setMaiorDeIdade(false);
    setBolsista(false);
    setIsActive(true);
    setDataContrato(undefined);
    setShowQuickRegister(false);
    setQuickNome("");
    setQuickCelular("");
  };

  const handleSaveQuickResponsavel = async () => {
    if (!quickNome.trim()) {
      toast.error("Nome do responsável é obrigatório");
      return;
    }

    if (!quickCelular.trim()) {
      toast.error("Celular do responsável é obrigatório");
      return;
    }

    try {
      const { data, error } = await supabase
        .from("responsaveis")
        .insert({
          nome_completo: quickNome,
          telefone: quickCelular,
        })
        .select()
        .single();

      if (error) throw error;

      toast.success("Responsável cadastrado com sucesso!");
      
      // Atualizar lista de responsáveis
      await fetchResponsaveis();
      
      // Selecionar o novo responsável
      setResponsavelId(data.id);
      
      // Limpar e fechar formulário rápido
      setQuickNome("");
      setQuickCelular("");
      setShowQuickRegister(false);
    } catch (error) {
      console.error(error);
      toast.error("Erro ao cadastrar responsável");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    if (!nomeAluno || !turmaId || !modalidade) {
      toast.error("Preencha todos os campos obrigatórios");
      setLoading(false);
      return;
    }

    if (!maiorDeIdade && !responsavelId) {
      toast.error("Para menores de idade, é obrigatório selecionar um responsável");
      setLoading(false);
      return;
    }

    if (maiorDeIdade && !telefoneCelular) {
      toast.error("Para alunos maiores de idade, é obrigatório informar o telefone");
      setLoading(false);
      return;
    }

    const alunoData = {
      nome_aluno: nomeAluno,
      nome_responsavel: maiorDeIdade ? null : nomeResponsavel,
      responsavel_id: maiorDeIdade ? null : responsavelId,
      telefone_celular: maiorDeIdade ? telefoneCelular : null,
      turma_id: turmaId,
      maior_de_idade: maiorDeIdade,
      bolsista: bolsista,
      is_active: isActive,
      data_contrato: dataContrato ? dataContrato.toISOString().split('T')[0] : null,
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

          <div className="flex items-center space-x-2">
            <Checkbox
              id="bolsista"
              checked={bolsista}
              onCheckedChange={(checked) => setBolsista(checked as boolean)}
            />
            <Label
              htmlFor="bolsista"
              className="text-sm font-normal cursor-pointer"
            >
              Aluno(a) é bolsista (não paga mensalidade)
            </Label>
          </div>

          {alunoId && (
            <div className="flex items-center justify-between space-x-2 p-3 rounded-lg border bg-muted/50">
              <div className="space-y-0.5">
                <Label htmlFor="isActive" className="text-base cursor-pointer">
                  Status do Cadastro
                </Label>
                <p className="text-xs text-muted-foreground">
                  {isActive ? "Aluno ativo no sistema" : "Aluno inativo (não aparece nas listas)"}
                </p>
              </div>
              <Switch
                id="isActive"
                checked={isActive}
                onCheckedChange={setIsActive}
              />
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="responsavel">
              Responsável{!maiorDeIdade && " *"}
            </Label>
            <Select value={responsavelId} onValueChange={setResponsavelId}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o responsável" />
              </SelectTrigger>
              <SelectContent>
                {responsaveis.map((resp) => (
                  <SelectItem key={resp.id} value={resp.id}>
                    {resp.nome_completo}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            {!showQuickRegister ? (
              <Button
                type="button"
                variant="link"
                className="px-0 h-auto text-xs"
                onClick={() => setShowQuickRegister(true)}
              >
                + Cadastrar Novo Responsável Rápido
              </Button>
            ) : (
              <div className="p-3 border rounded-lg bg-muted/50 space-y-3 mt-2">
                <p className="text-xs font-medium">Cadastro Rápido de Responsável</p>
                <div className="space-y-2">
                  <Label htmlFor="quickNome" className="text-xs">Nome Completo *</Label>
                  <Input
                    id="quickNome"
                    value={quickNome}
                    onChange={(e) => setQuickNome(e.target.value)}
                    placeholder="Digite o nome completo"
                    className="h-8 text-sm"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="quickCelular" className="text-xs">Celular *</Label>
                  <Input
                    id="quickCelular"
                    value={quickCelular}
                    onChange={(e) => setQuickCelular(e.target.value)}
                    placeholder="(00) 00000-0000"
                    className="h-8 text-sm"
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleSaveQuickResponsavel}
                    className="flex-1"
                  >
                    Salvar e Selecionar
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setShowQuickRegister(false);
                      setQuickNome("");
                      setQuickCelular("");
                    }}
                  >
                    Cancelar
                  </Button>
                </div>
              </div>
            )}
          </div>

          {maiorDeIdade && (
            <div className="space-y-2">
              <Label htmlFor="telefoneCelular">Celular do Aluno *</Label>
              <Input
                id="telefoneCelular"
                value={telefoneCelular}
                onChange={(e) => setTelefoneCelular(e.target.value)}
                placeholder="(00) 00000-0000"
                required
              />
            </div>
          )}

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
                <SelectItem value="Instrumentos">Instrumentos</SelectItem>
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
            <Label>Data de Início do Contrato</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !dataContrato && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {dataContrato ? format(dataContrato, "dd/MM/yyyy") : "Selecione a data"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={dataContrato}
                  onSelect={setDataContrato}
                  initialFocus
                  className="pointer-events-auto"
                />
              </PopoverContent>
            </Popover>
            <p className="text-xs text-muted-foreground">
              Esta data será usada para controle de rematrícula (a cada 6 meses)
            </p>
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