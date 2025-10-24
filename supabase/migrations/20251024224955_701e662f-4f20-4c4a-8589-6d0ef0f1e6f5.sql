-- Adicionar campo modalidade na tabela turmas
ALTER TABLE turmas ADD COLUMN IF NOT EXISTS modalidade TEXT NOT NULL DEFAULT 'Dança';

-- Adicionar constraint para validar modalidades
ALTER TABLE turmas DROP CONSTRAINT IF EXISTS turmas_modalidade_check;
ALTER TABLE turmas ADD CONSTRAINT turmas_modalidade_check 
  CHECK (modalidade IN ('Dança', 'Taekwondo', 'Canto'));

-- Tornar telefone obrigatório para todos os alunos (não apenas menores de idade)
-- Renomear a coluna para refletir que agora é do aluno ou responsável
ALTER TABLE alunos RENAME COLUMN telefone_whatsapp TO telefone_celular;
ALTER TABLE alunos ALTER COLUMN telefone_celular SET NOT NULL;