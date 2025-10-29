
-- Corrigir pagamentos de "Mensalidade e Matrícula" que foram salvos com valor total
-- Devem ter apenas o valor da mensalidade (valor total - 20)

UPDATE pagamentos p
SET 
  valor = CASE 
    WHEN a.turma_id IN (SELECT id FROM turmas WHERE modalidade = 'Dança') THEN 100.00
    WHEN a.turma_id IN (SELECT id FROM turmas WHERE modalidade = 'Taekwondo') THEN 80.00
    WHEN a.turma_id IN (SELECT id FROM turmas WHERE modalidade = 'Canto') THEN 100.00
    ELSE 100.00
  END,
  valor_recebido = CASE 
    WHEN a.turma_id IN (SELECT id FROM turmas WHERE modalidade = 'Dança') THEN 100.00
    WHEN a.turma_id IN (SELECT id FROM turmas WHERE modalidade = 'Taekwondo') THEN 80.00
    WHEN a.turma_id IN (SELECT id FROM turmas WHERE modalidade = 'Canto') THEN 100.00
    ELSE 100.00
  END,
  valor_pago = CASE 
    WHEN a.turma_id IN (SELECT id FROM turmas WHERE modalidade = 'Dança') THEN 100.00
    WHEN a.turma_id IN (SELECT id FROM turmas WHERE modalidade = 'Taekwondo') THEN 80.00
    WHEN a.turma_id IN (SELECT id FROM turmas WHERE modalidade = 'Canto') THEN 100.00
    ELSE 100.00
  END
FROM alunos a
WHERE p.aluno_id = a.id
  AND p.id IN (
    SELECT p2.id 
    FROM pagamentos p2
    INNER JOIN caixa c ON c.pagamento_id = p2.id
    WHERE c.categoria = 'Mensalidade e Matrícula'
  );
