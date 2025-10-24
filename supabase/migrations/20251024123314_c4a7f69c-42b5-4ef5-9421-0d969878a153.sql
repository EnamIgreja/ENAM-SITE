-- Adicionar coluna telefone_whatsapp na tabela alunos
ALTER TABLE public.alunos 
ADD COLUMN telefone_whatsapp TEXT;

-- Adicionar colunas data_vencimento e boleto_url na tabela pagamentos
ALTER TABLE public.pagamentos 
ADD COLUMN data_vencimento DATE,
ADD COLUMN boleto_url TEXT;

-- Criar tabela de logs de notificações
CREATE TABLE public.notificacoes_cobranca (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  pagamento_id UUID NOT NULL REFERENCES public.pagamentos(id) ON DELETE CASCADE,
  data_envio TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  status TEXT NOT NULL CHECK (status IN ('ENVIADA', 'FALHA')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Habilitar RLS na tabela notificacoes_cobranca
ALTER TABLE public.notificacoes_cobranca ENABLE ROW LEVEL SECURITY;

-- Criar política para permitir todas as operações (ajuste conforme necessário)
CREATE POLICY "Permitir todas operações em notificacoes_cobranca" 
ON public.notificacoes_cobranca 
FOR ALL 
USING (true) 
WITH CHECK (true);

-- Criar índice para melhorar performance nas consultas por pagamento_id
CREATE INDEX idx_notificacoes_cobranca_pagamento_id ON public.notificacoes_cobranca(pagamento_id);