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
    turma: {
      nome: string;
    };
  };
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
}

const AlunoCard = ({ aluno, onEdit, onDelete }: AlunoCardProps) => {
  return (
    <Card className="hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
        <CardContent className="pt-6">
          <div className="space-y-3">
            <div className="flex items-start gap-2">
              <User className="h-5 w-5 text-primary mt-0.5" />
              <div className="flex-1">
                <p className="text-sm text-muted-foreground">Aluno</p>
                <p className="font-semibold">{aluno.nome_aluno}</p>
                {aluno.maior_de_idade && (
                  <Badge variant="outline" className="mt-1">Maior de Idade</Badge>
                )}
              </div>
            </div>
            {!aluno.maior_de_idade && aluno.nome_responsavel && (
              <div className="flex items-start gap-2">
                <Users className="h-5 w-5 text-primary mt-0.5" />
                <div>
                  <p className="text-sm text-muted-foreground">Responsável</p>
                  <p className="font-medium">{aluno.nome_responsavel}</p>
                </div>
              </div>
            )}
            <div className="flex items-center justify-between">
              <Badge variant="secondary" className="w-fit">
                {aluno.turma.nome}
              </Badge>
            </div>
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