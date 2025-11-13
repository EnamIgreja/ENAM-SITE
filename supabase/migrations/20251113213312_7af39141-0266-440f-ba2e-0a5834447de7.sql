-- Criar view que une responsáveis e alunos maiores de idade
CREATE OR REPLACE VIEW pagadores_view AS
SELECT 
  id,
  nome_completo AS nome,
  'responsavel' AS tipo,
  telefone
FROM responsaveis
UNION ALL
SELECT 
  id,
  nome_aluno AS nome,
  'aluno' AS tipo,
  telefone_celular AS telefone
FROM alunos
WHERE maior_de_idade = true;

-- Grant permissions to read the view
GRANT SELECT ON pagadores_view TO authenticated, anon;