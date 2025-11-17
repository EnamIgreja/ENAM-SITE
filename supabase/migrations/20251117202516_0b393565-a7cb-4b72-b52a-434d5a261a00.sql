-- Criar tabela para controlar histórico de parcelas de eventos
CREATE TABLE IF NOT EXISTS public.historico_parcelas_evento (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  participante_id UUID NOT NULL REFERENCES public.participantes_evento(id) ON DELETE CASCADE,
  numero_parcela INTEGER NOT NULL,
  data_vencimento DATE NOT NULL,
  valor_parcela NUMERIC NOT NULL,
  status_pagamento TEXT NOT NULL DEFAULT 'pendente',
  data_pagamento DATE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT historico_parcelas_evento_numero_parcela_check CHECK (numero_parcela > 0)
);

-- Habilitar RLS
ALTER TABLE public.historico_parcelas_evento ENABLE ROW LEVEL SECURITY;

-- Criar política de acesso total
CREATE POLICY "Allow all access to historico_parcelas_evento"
ON public.historico_parcelas_evento
FOR ALL
USING (true)
WITH CHECK (true);

-- Criar índices para melhor performance
CREATE INDEX idx_historico_parcelas_participante ON public.historico_parcelas_evento(participante_id);
CREATE INDEX idx_historico_parcelas_vencimento ON public.historico_parcelas_evento(data_vencimento);

COMMENT ON TABLE public.historico_parcelas_evento IS 'Tabela para controlar o histórico de parcelas de participantes de eventos';
COMMENT ON COLUMN public.historico_parcelas_evento.participante_id IS 'ID do participante do evento';
COMMENT ON COLUMN public.historico_parcelas_evento.numero_parcela IS 'Número da parcela (1, 2, 3, etc.)';
COMMENT ON COLUMN public.historico_parcelas_evento.data_vencimento IS 'Data de vencimento da parcela';
COMMENT ON COLUMN public.historico_parcelas_evento.valor_parcela IS 'Valor da parcela';
COMMENT ON COLUMN public.historico_parcelas_evento.status_pagamento IS 'Status do pagamento: pendente, pago, atrasado';