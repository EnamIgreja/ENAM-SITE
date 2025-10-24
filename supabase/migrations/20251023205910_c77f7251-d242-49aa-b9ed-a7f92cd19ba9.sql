-- Adicionar coluna maior_de_idade na tabela alunos
ALTER TABLE public.alunos 
ADD COLUMN maior_de_idade BOOLEAN NOT NULL DEFAULT false;

-- Permitir que nome_responsavel seja opcional
ALTER TABLE public.alunos 
ALTER COLUMN nome_responsavel DROP NOT NULL;