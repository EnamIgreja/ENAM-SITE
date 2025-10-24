-- Criar tabela de pagamentos
CREATE TABLE public.pagamentos (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  aluno_id UUID NOT NULL REFERENCES public.alunos(id) ON DELETE CASCADE,
  mes_referencia DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'pago_boleto', 'pago_pix')),
  valor DECIMAL(10,2) NOT NULL DEFAULT 100.00,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(aluno_id, mes_referencia)
);

-- Habilitar RLS
ALTER TABLE public.pagamentos ENABLE ROW LEVEL SECURITY;

-- Criar política para permitir todas operações
CREATE POLICY "Permitir todas operações em pagamentos"
ON public.pagamentos
FOR ALL
USING (true)
WITH CHECK (true);

-- Criar trigger para atualizar updated_at
CREATE TRIGGER update_pagamentos_updated_at
BEFORE UPDATE ON public.pagamentos
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Criar índice para melhor performance
CREATE INDEX idx_pagamentos_aluno_id ON public.pagamentos(aluno_id);
CREATE INDEX idx_pagamentos_mes_referencia ON public.pagamentos(mes_referencia);