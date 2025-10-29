-- Adiciona coluna user_id na tabela professores
ALTER TABLE public.professores 
ADD COLUMN user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;

-- Cria índice para melhor performance
CREATE INDEX idx_professores_user_id ON public.professores(user_id);

-- Atualiza políticas RLS de turmas para usar a relação professores.user_id
DROP POLICY IF EXISTS "Professores podem ver suas turmas" ON public.turmas;
CREATE POLICY "Professores podem ver suas turmas" 
ON public.turmas 
FOR SELECT 
TO authenticated
USING (
  has_role(auth.uid(), 'admin'::app_role) 
  OR EXISTS (
    SELECT 1 FROM public.professores p
    WHERE p.id = turmas.professor_id
    AND p.user_id = auth.uid()
  )
);

-- Atualiza políticas RLS de alunos
DROP POLICY IF EXISTS "Professores podem ver alunos de suas turmas" ON public.alunos;
CREATE POLICY "Professores podem ver alunos de suas turmas" 
ON public.alunos 
FOR SELECT 
TO authenticated
USING (
  has_role(auth.uid(), 'admin'::app_role)
  OR EXISTS (
    SELECT 1 FROM public.turmas t
    JOIN public.professores p ON t.professor_id = p.id
    WHERE t.id = alunos.turma_id
    AND p.user_id = auth.uid()
  )
);

-- Atualiza políticas RLS de presencas para usar a relação
DROP POLICY IF EXISTS "Professores podem ver presencas de suas turmas" ON public.presencas;
DROP POLICY IF EXISTS "Professores podem registrar presenca de suas turmas" ON public.presencas;
DROP POLICY IF EXISTS "Professores podem atualizar presenca de suas turmas" ON public.presencas;

CREATE POLICY "Professores podem ver presencas de suas turmas" 
ON public.presencas 
FOR SELECT 
TO authenticated
USING (
  has_role(auth.uid(), 'admin'::app_role)
  OR EXISTS (
    SELECT 1 FROM public.turmas t
    JOIN public.professores p ON t.professor_id = p.id
    WHERE t.id = presencas.turma_id
    AND p.user_id = auth.uid()
  )
);

CREATE POLICY "Professores podem registrar presenca de suas turmas" 
ON public.presencas 
FOR INSERT 
TO authenticated
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role)
  OR EXISTS (
    SELECT 1 FROM public.turmas t
    JOIN public.professores p ON t.professor_id = p.id
    WHERE t.id = presencas.turma_id
    AND p.user_id = auth.uid()
  )
);

CREATE POLICY "Professores podem atualizar presenca de suas turmas" 
ON public.presencas 
FOR UPDATE 
TO authenticated
USING (
  has_role(auth.uid(), 'admin'::app_role)
  OR EXISTS (
    SELECT 1 FROM public.turmas t
    JOIN public.professores p ON t.professor_id = p.id
    WHERE t.id = presencas.turma_id
    AND p.user_id = auth.uid()
  )
)
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role)
  OR EXISTS (
    SELECT 1 FROM public.turmas t
    JOIN public.professores p ON t.professor_id = p.id
    WHERE t.id = presencas.turma_id
    AND p.user_id = auth.uid()
  )
);