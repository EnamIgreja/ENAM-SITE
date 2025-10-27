-- Criar tabela para livro caixa
CREATE TABLE IF NOT EXISTS public.livro_caixa (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  nome_pagador TEXT NOT NULL,
  mes_referencia INTEGER NOT NULL CHECK (mes_referencia >= 1 AND mes_referencia <= 12),
  ano_referencia INTEGER NOT NULL,
  aluno_id UUID NOT NULL REFERENCES public.alunos(id) ON DELETE CASCADE,
  forma_pagamento TEXT NOT NULL CHECK (forma_pagamento IN ('Pix', 'Boleto')),
  data_registro TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Habilitar RLS
ALTER TABLE public.livro_caixa ENABLE ROW LEVEL SECURITY;

-- Criar política para permitir todas operações
CREATE POLICY "Permitir todas operações em livro_caixa"
ON public.livro_caixa
FOR ALL
USING (true)
WITH CHECK (true);

-- Criar trigger para atualizar updated_at
CREATE TRIGGER update_livro_caixa_updated_at
BEFORE UPDATE ON public.livro_caixa
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Criar índice para buscar por mês/ano
CREATE INDEX idx_livro_caixa_mes_ano ON public.livro_caixa(ano_referencia, mes_referencia);