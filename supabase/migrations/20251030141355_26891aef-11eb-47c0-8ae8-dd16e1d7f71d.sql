-- Adicionar coluna is_active na tabela alunos
ALTER TABLE public.alunos 
ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT TRUE;

-- Criar índice para melhor performance nas consultas
CREATE INDEX idx_alunos_is_active ON public.alunos(is_active);