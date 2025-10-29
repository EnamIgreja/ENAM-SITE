import { useAuth } from "@/hooks/useAuth";
import Header from "@/components/Header";
import { AttendanceList } from "@/components/AttendanceList";

const ProfessorPresenca = () => {
  const { loading, isProfessor } = useAuth(true, false);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p>Carregando...</p>
      </div>
    );
  }

  if (!isProfessor) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto px-4 py-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold mb-4">Acesso Negado</h1>
            <p className="text-muted-foreground">
              Esta área é restrita para professores.
            </p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="mb-6">
          <h1 className="text-3xl font-bold mb-2">Lista de Presença</h1>
          <p className="text-muted-foreground">
            Registre a presença dos alunos de suas turmas
          </p>
        </div>
        <AttendanceList />
      </main>
    </div>
  );
};

export default ProfessorPresenca;
