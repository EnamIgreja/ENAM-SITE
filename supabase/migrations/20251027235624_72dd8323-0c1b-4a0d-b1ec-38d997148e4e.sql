-- Create professores table
CREATE TABLE public.professores (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  nome_completo TEXT NOT NULL,
  telefone TEXT NOT NULL,
  modalidade TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.professores ENABLE ROW LEVEL SECURITY;

-- Create policy for public access
CREATE POLICY "Allow all access to professores" 
ON public.professores 
FOR ALL 
USING (true) 
WITH CHECK (true);

-- Add professor_id to turmas table
ALTER TABLE public.turmas 
ADD COLUMN professor_id UUID REFERENCES public.professores(id) ON DELETE SET NULL;

-- Create index for better performance
CREATE INDEX idx_professores_modalidade ON public.professores(modalidade);
CREATE INDEX idx_turmas_professor_id ON public.turmas(professor_id);