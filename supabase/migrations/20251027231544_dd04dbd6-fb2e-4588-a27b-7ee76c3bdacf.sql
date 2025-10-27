-- Adicionar coluna bolsista na tabela alunos
ALTER TABLE public.alunos 
ADD COLUMN bolsista boolean NOT NULL DEFAULT false;