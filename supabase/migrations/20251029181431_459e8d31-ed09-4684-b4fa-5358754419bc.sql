
-- Corrigir TODOS os pagamentos que estão com valores incorretos
-- baseado na modalidade da turma do aluno

UPDATE pagamentos p
SET 
  valor = CASE 
    WHEN t.modalidade = 'Dança' THEN 100.00
    WHEN t.modalidade = 'Taekwondo' THEN 80.00
    WHEN t.modalidade = 'Canto' THEN 100.00
    ELSE 100.00
  END,
  valor_recebido = CASE 
    WHEN t.modalidade = 'Dança' AND p.valor_recebido IS NOT NULL THEN 
      CASE 
        WHEN p.valor_recebido > 110 THEN 100.00  -- Se valor for maior que 110, é mensalidade+matrícula, corrigir para apenas mensalidade
        ELSE p.valor_recebido  -- Senão, manter o valor original
      END
    WHEN t.modalidade = 'Taekwondo' AND p.valor_recebido IS NOT NULL THEN 
      CASE 
        WHEN p.valor_recebido > 90 THEN 80.00
        ELSE p.valor_recebido
      END
    WHEN t.modalidade = 'Canto' AND p.valor_recebido IS NOT NULL THEN 
      CASE 
        WHEN p.valor_recebido > 110 THEN 100.00
        ELSE p.valor_recebido
      END
    ELSE p.valor_recebido
  END,
  valor_pago = CASE 
    WHEN t.modalidade = 'Dança' AND p.valor_pago IS NOT NULL THEN 
      CASE 
        WHEN p.valor_pago > 110 THEN 100.00
        ELSE p.valor_pago
      END
    WHEN t.modalidade = 'Taekwondo' AND p.valor_pago IS NOT NULL THEN 
      CASE 
        WHEN p.valor_pago > 90 THEN 80.00
        ELSE p.valor_pago
      END
    WHEN t.modalidade = 'Canto' AND p.valor_pago IS NOT NULL THEN 
      CASE 
        WHEN p.valor_pago > 110 THEN 100.00
        ELSE p.valor_pago
      END
    ELSE p.valor_pago
  END
FROM alunos a
JOIN turmas t ON a.turma_id = t.id
WHERE p.aluno_id = a.id;
