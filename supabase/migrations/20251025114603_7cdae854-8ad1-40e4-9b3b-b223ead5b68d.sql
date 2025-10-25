-- Adicionar campo data_matricula na tabela alunos
ALTER TABLE alunos ADD COLUMN IF NOT EXISTS data_matricula DATE NOT NULL DEFAULT CURRENT_DATE;