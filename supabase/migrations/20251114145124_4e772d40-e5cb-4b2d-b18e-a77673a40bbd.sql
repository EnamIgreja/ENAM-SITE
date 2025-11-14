-- Criar tabela de participantes do evento
CREATE TABLE IF NOT EXISTS public.participantes_evento (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  evento_id UUID NOT NULL REFERENCES public.eventos(id) ON DELETE CASCADE,
  aluno_id UUID NOT NULL REFERENCES public.alunos(id) ON DELETE CASCADE,
  responsavel_id UUID REFERENCES public.responsaveis(id) ON DELETE SET NULL,
  turma_id UUID NOT NULL REFERENCES public.turmas(id) ON DELETE CASCADE,
  metodo_pagamento TEXT NOT NULL,
  valor_total_participacao NUMERIC NOT NULL,
  numero_parcelas INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.participantes_evento ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Allow all access to participantes_evento" 
ON public.participantes_evento 
FOR ALL 
USING (true)
WITH CHECK (true);

-- Add trigger for updated_at
CREATE TRIGGER update_participantes_evento_updated_at
BEFORE UPDATE ON public.participantes_evento
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();