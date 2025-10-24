-- Adicionar colunas para comprovante de pagamento na tabela pagamentos
ALTER TABLE pagamentos 
ADD COLUMN IF NOT EXISTS comprovante_url TEXT,
ADD COLUMN IF NOT EXISTS data_pagamento DATE,
ADD COLUMN IF NOT EXISTS valor_pago NUMERIC,
ADD COLUMN IF NOT EXISTS nome_pagador TEXT;