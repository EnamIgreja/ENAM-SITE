-- Adicionar coluna valor na tabela livro_caixa
ALTER TABLE public.livro_caixa 
ADD COLUMN valor NUMERIC NOT NULL DEFAULT 100.00;