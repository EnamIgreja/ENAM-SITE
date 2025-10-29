-- Remove política permissiva demais em turmas
DROP POLICY IF EXISTS "Allow all access to turmas" ON public.turmas;

-- Política para professores verem apenas suas turmas
DROP POLICY IF EXISTS "Professores podem ver suas turmas" ON public.turmas;
CREATE POLICY "Professores podem ver suas turmas" 
ON public.turmas 
FOR SELECT 
TO authenticated
USING (
  has_role(auth.uid(), 'admin'::app_role) 
  OR professor_id = auth.uid()
);

-- Política para admins gerenciarem turmas
CREATE POLICY "Admins podem gerenciar turmas" 
ON public.turmas 
FOR ALL 
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Remove políticas antigas de presencas que podem estar incorretas
DROP POLICY IF EXISTS "Professores podem atualizar presenca de suas turmas" ON public.presencas;
DROP POLICY IF EXISTS "Professores podem registrar presenca de suas turmas" ON public.presencas;
DROP POLICY IF EXISTS "Professores podem ver presencas de suas turmas" ON public.presencas;

-- Recria políticas corretas para presencas
CREATE POLICY "Professores podem ver presencas de suas turmas" 
ON public.presencas 
FOR SELECT 
TO authenticated
USING (
  has_role(auth.uid(), 'admin'::app_role)
  OR EXISTS (
    SELECT 1 FROM public.turmas t
    WHERE t.id = presencas.turma_id
    AND t.professor_id = auth.uid()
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
    WHERE t.id = presencas.turma_id
    AND t.professor_id = auth.uid()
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
    WHERE t.id = presencas.turma_id
    AND t.professor_id = auth.uid()
  )
)
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role)
  OR EXISTS (
    SELECT 1 FROM public.turmas t
    WHERE t.id = presencas.turma_id
    AND t.professor_id = auth.uid()
  )
);