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
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Participante {
  id: string;
  alunos: { nome_aluno: string };
}

interface DeleteParticipanteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  participante: Participante | null;
  onSuccess: () => void;
}

export function DeleteParticipanteDialog({
  open,
  onOpenChange,
  participante,
  onSuccess,
}: DeleteParticipanteDialogProps) {
  const { toast } = useToast();

  const handleDelete = async () => {
    if (!participante) return;

    try {
      const { error } = await supabase
        .from("participantes_evento")
        .delete()
        .eq("id", participante.id);

      if (error) throw error;

      toast({
        title: "Participante excluído",
        description: "O participante foi removido do evento com sucesso",
      });

      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      toast({
        title: "Erro ao excluir participante",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Confirmar Exclusão</AlertDialogTitle>
          <AlertDialogDescription>
            Tem certeza que deseja remover{" "}
            <strong>{participante?.alunos?.nome_aluno}</strong> deste evento?
            Esta ação é irreversível.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
            Confirmar Exclusão
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
