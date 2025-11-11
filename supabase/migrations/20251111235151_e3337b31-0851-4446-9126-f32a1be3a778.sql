-- Criar tabela de responsáveis
CREATE TABLE public.responsaveis (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  nome_completo TEXT NOT NULL,
  telefone TEXT,
  email TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Adicionar responsavel_id na tabela alunos
ALTER TABLE public.alunos 
ADD COLUMN responsavel_id UUID REFERENCES public.responsaveis(id);

-- Adicionar campos de entrada/recebimento na tabela transacoes_eventos
ALTER TABLE public.transacoes_eventos
ADD COLUMN responsavel_id UUID REFERENCES public.responsaveis(id),
ADD COLUMN aluno_id UUID REFERENCES public.alunos(id),
ADD COLUMN parcela_referente TEXT,
ADD COLUMN metodo_pagamento TEXT;

-- Habilitar RLS na tabela responsaveis
ALTER TABLE public.responsaveis ENABLE ROW LEVEL SECURITY;

-- Política para permitir acesso total a responsaveis
CREATE POLICY "Allow all access to responsaveis"
ON public.responsaveis
FOR ALL
USING (true)
WITH CHECK (true);

-- Criar índices para melhor performance
CREATE INDEX idx_alunos_responsavel_id ON public.alunos(responsavel_id);
CREATE INDEX idx_transacoes_eventos_responsavel_id ON public.transacoes_eventos(responsavel_id);
CREATE INDEX idx_transacoes_eventos_aluno_id ON public.transacoes_eventos(aluno_id);