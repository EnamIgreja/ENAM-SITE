-- 2. Criar tabela de presencas
CREATE TABLE IF NOT EXISTS public.presencas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  aluno_id UUID NOT NULL REFERENCES public.alunos(id) ON DELETE CASCADE,
  turma_id UUID NOT NULL REFERENCES public.turmas(id) ON DELETE CASCADE,
  data DATE NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('PRESENTE', 'AUSENTE', 'JUSTIFICADA')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(aluno_id, turma_id, data)
);

-- 3. Habilitar RLS na tabela presencas
ALTER TABLE public.presencas ENABLE ROW LEVEL SECURITY;

-- 4. Políticas RLS para presencas
-- Professores podem ver presenças das suas turmas
CREATE POLICY "Professores podem ver presencas de suas turmas"
ON public.presencas
FOR SELECT
USING (
  public.has_role(auth.uid(), 'professor'::app_role) 
  AND EXISTS (
    SELECT 1 FROM public.turmas t
    INNER JOIN public.professores p ON t.professor_id = p.id
    INNER JOIN public.user_roles ur ON ur.user_id = auth.uid()
    WHERE t.id = presencas.turma_id
  )
);

-- Professores podem registrar presença nas suas turmas
CREATE POLICY "Professores podem registrar presenca de suas turmas"
ON public.presencas
FOR INSERT
WITH CHECK (
  public.has_role(auth.uid(), 'professor'::app_role)
  AND EXISTS (
    SELECT 1 FROM public.turmas t
    INNER JOIN public.professores p ON t.professor_id = p.id
    INNER JOIN public.user_roles ur ON ur.user_id = auth.uid()
    WHERE t.id = presencas.turma_id
  )
);

-- Professores podem atualizar presença nas suas turmas
CREATE POLICY "Professores podem atualizar presenca de suas turmas"
ON public.presencas
FOR UPDATE
USING (
  public.has_role(auth.uid(), 'professor'::app_role)
  AND EXISTS (
    SELECT 1 FROM public.turmas t
    INNER JOIN public.professores p ON t.professor_id = p.id
    INNER JOIN public.user_roles ur ON ur.user_id = auth.uid()
    WHERE t.id = presencas.turma_id
  )
);

-- Admins podem fazer tudo
CREATE POLICY "Admins podem gerenciar presencas"
ON public.presencas
FOR ALL
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- 5. Trigger para atualizar updated_at
CREATE TRIGGER update_presencas_updated_at
BEFORE UPDATE ON public.presencas
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- 6. Atualizar políticas RLS para alunos (professores podem ver alunos de suas turmas)
CREATE POLICY "Professores podem ver alunos de suas turmas"
ON public.alunos
FOR SELECT
USING (
  public.has_role(auth.uid(), 'professor'::app_role)
  AND EXISTS (
    SELECT 1 FROM public.turmas t
    INNER JOIN public.professores p ON t.professor_id = p.id
    INNER JOIN public.user_roles ur ON ur.user_id = auth.uid()
    WHERE t.id = alunos.turma_id
  )
);

-- 7. Atualizar políticas RLS para turmas (professores podem ver suas turmas)
CREATE POLICY "Professores podem ver suas turmas"
ON public.turmas
FOR SELECT
USING (
  public.has_role(auth.uid(), 'professor'::app_role)
  AND EXISTS (
    SELECT 1 FROM public.professores p
    INNER JOIN public.user_roles ur ON ur.user_id = auth.uid()
    WHERE p.id = turmas.professor_id
  )
);