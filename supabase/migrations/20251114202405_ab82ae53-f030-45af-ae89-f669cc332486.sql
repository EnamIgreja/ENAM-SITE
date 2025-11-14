-- Adicionar colunas para controle de pagamento de participantes
ALTER TABLE participantes_evento
ADD COLUMN data_primeira_parcela DATE,
ADD COLUMN situacao_pagamento TEXT DEFAULT 'Participar';

-- Comentários para documentação
COMMENT ON COLUMN participantes_evento.data_primeira_parcela IS 'Data do primeiro pagamento/parcela do participante';
COMMENT ON COLUMN participantes_evento.situacao_pagamento IS 'Situação do participante: Participar, Desistiu, etc.';