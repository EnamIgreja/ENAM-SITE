import { Edit, Trash2, User, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface AlunoCardProps {
  aluno: {
    id: string;
    nome_aluno: string;
    nome_responsavel: string;
    maior_de_idade: boolean;
    bolsista: boolean;
    telefone_celular?: string;
    turma: {
      nome: string;
      modalidade: string;
      professores?: {
        nome_completo: string;
      };
    } | null;
    responsavel?: {
      nome_completo: string;
      telefone: string;
    } | null;
  };
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
}

const AlunoCard = ({ aluno, onEdit, onDelete }: AlunoCardProps) => {
  const getModalidadeColors = () => {
    if (!aluno.turma) {
      return {
        border: 'border-l-4 border-l-muted',
        bg: 'bg-muted/30',
        icon: 'text-muted-foreground',
        badge: 'bg-muted text-muted-foreground'
      };
    }
    
    switch (aluno.turma.modalidade) {
      case 'Dança':
        return {
          border: 'border-l-4 border-l-[hsl(var(--danca))]',
          bg: 'bg-[hsl(var(--danca-light))]',
          icon: 'text-[hsl(var(--danca))]',
          badge: 'bg-[hsl(var(--danca))] text-white hover:bg-[hsl(var(--danca))]'
        };
      case 'Canto':
        return {
          border: 'border-l-4 border-l-[hsl(var(--canto))]',
          bg: 'bg-[hsl(var(--canto-light))]',
          icon: 'text-[hsl(var(--canto))]',
          badge: 'bg-[hsl(var(--canto))] text-white hover:bg-[hsl(var(--canto))]'
        };
      case 'Taekwondo':
        return {
          border: 'border-l-4 border-l-[hsl(var(--taekwondo))]',
          bg: 'bg-[hsl(var(--taekwondo-light))]',
          icon: 'text-[hsl(var(--taekwondo))]',
          badge: 'bg-[hsl(var(--taekwondo))] text-white hover:bg-[hsl(var(--taekwondo))]'
        };
      case 'Instrumentos':
        return {
          border: 'border-l-4 border-l-[hsl(var(--instrumentos))]',
          bg: 'bg-[hsl(var(--instrumentos-light))]',
          icon: 'text-[hsl(var(--instrumentos))]',
          badge: 'bg-[hsl(var(--instrumentos))] text-white hover:bg-[hsl(var(--instrumentos))]'
        };
      default:
        return {
          border: 'border-l-4 border-l-primary',
          bg: 'bg-muted/30',
          icon: 'text-primary',
          badge: 'bg-primary text-primary-foreground'
        };
    }
  };

  const colors = getModalidadeColors();

  return (
    <Card className={`hover:shadow-lg transition-all duration-300 hover:-translate-y-1 ${colors.border} ${colors.bg} overflow-hidden`}>
        <CardContent className="pt-6">
          <div className="space-y-3">
            <div className="flex items-start gap-2">
              <User className={`h-5 w-5 ${colors.icon} mt-0.5`} />
              <div className="flex-1">
                <p className="text-sm text-muted-foreground">Aluno</p>
                <p className="font-semibold">{aluno.nome_aluno}</p>
                <div className="flex gap-1 mt-1 flex-wrap">
                  {aluno.maior_de_idade && (
                    <Badge variant="outline">Maior de Idade</Badge>
                  )}
                  {aluno.bolsista && (
                    <Badge variant="secondary" className="bg-amber-500/10 text-amber-600 border-amber-500/20 dark:text-amber-400">
                      Bolsista
                    </Badge>
                  )}
                </div>
              </div>
            </div>
            {!aluno.maior_de_idade && aluno.nome_responsavel && (
              <div className="flex items-start gap-2">
                <Users className={`h-5 w-5 ${colors.icon} mt-0.5`} />
                <div>
                  <p className="text-sm text-muted-foreground">Responsável</p>
                  <p className="font-medium">{aluno.nome_responsavel}</p>
                </div>
              </div>
            )}
            <div className="flex flex-col gap-2">
              {aluno.turma ? (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <Badge className={colors.badge}>
                      {aluno.turma.modalidade}
                    </Badge>
                    <Badge variant="secondary" className="w-fit">
                      {aluno.turma.nome}
                    </Badge>
                  </div>
                  {aluno.turma.professores && (
                    <p className="text-xs text-muted-foreground">
                      Prof: {aluno.turma.professores.nome_completo}
                    </p>
                  )}
                </>
              ) : (
                <Badge variant="secondary" className="w-fit">
                  Sem turma atribuída
                </Badge>
              )}
            </div>
            {aluno.responsavel && aluno.responsavel.telefone ? (
              <p className="text-xs text-muted-foreground">
                Responsável: {aluno.responsavel.nome_completo} - {aluno.responsavel.telefone}
              </p>
            ) : aluno.maior_de_idade && aluno.telefone_celular ? (
              <p className="text-xs text-muted-foreground">
                Contato: Próprio Aluno - {aluno.telefone_celular}
              </p>
            ) : null}
          </div>
        </CardContent>
        <CardFooter className="gap-2 pt-0 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onEdit(aluno.id)}
            className="flex-1"
          >
            <Edit className="h-4 w-4 mr-2" />
            Editar
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => onDelete(aluno.id)}
            className="flex-1"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Deletar
          </Button>
        </CardFooter>
      </Card>
  );
};

export default AlunoCard;