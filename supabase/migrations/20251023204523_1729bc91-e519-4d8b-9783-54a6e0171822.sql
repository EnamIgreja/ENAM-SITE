-- Criar tabela de turmas
CREATE TABLE public.turmas (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  nome TEXT NOT NULL UNIQUE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Inserir turmas padrão
INSERT INTO public.turmas (nome) VALUES
  ('Ballet Clássico I'),
  ('Ballet Clássico II'),
  ('Baby Class (Manhã)'),
  ('Baby Class (Tarde)'),
  ('Ballet Avançado: Técnica de Pontas'),
  ('Dança Contemporânea (Infantil)');

-- Criar tabela de alunos
CREATE TABLE public.alunos (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  nome_aluno TEXT NOT NULL,
  nome_responsavel TEXT NOT NULL,
  turma_id UUID NOT NULL REFERENCES public.turmas(id) ON DELETE RESTRICT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Habilitar RLS (como é um sistema interno, vamos permitir acesso público por enquanto)
ALTER TABLE public.turmas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alunos ENABLE ROW LEVEL SECURITY;

-- Políticas para permitir todas as operações (sistema interno de gestão)
CREATE POLICY "Permitir todas operações em turmas" 
ON public.turmas 
FOR ALL 
USING (true)
WITH CHECK (true);

CREATE POLICY "Permitir todas operações em alunos" 
ON public.alunos 
FOR ALL 
USING (true)
WITH CHECK (true);

-- Criar função para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger para atualizar updated_at em alunos
CREATE TRIGGER update_alunos_updated_at
BEFORE UPDATE ON public.alunos
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Índices para melhorar performance
CREATE INDEX idx_alunos_turma_id ON public.alunos(turma_id);
CREATE INDEX idx_alunos_nome_responsavel ON public.alunos(nome_responsavel);