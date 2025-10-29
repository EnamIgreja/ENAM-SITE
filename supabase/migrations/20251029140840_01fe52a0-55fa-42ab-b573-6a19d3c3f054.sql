-- Adicionar coluna categoria na tabela caixa
ALTER TABLE public.caixa
ADD COLUMN categoria text NOT NULL DEFAULT 'Mensalidade';

-- Adicionar um comentário explicativo
COMMENT ON COLUMN public.caixa.categoria IS 'Categoria da movimentação: Mensalidade, Fardamento, Mensalidade e Matrícula, Ofertas, Espetáculo';