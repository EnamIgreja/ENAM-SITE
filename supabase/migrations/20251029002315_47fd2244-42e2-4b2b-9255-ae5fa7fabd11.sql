-- Adicionar coluna dias_da_semana na tabela turmas
ALTER TABLE public.turmas 
ADD COLUMN dias_da_semana TEXT[] DEFAULT ARRAY[]::TEXT[];

-- Adicionar comentário explicativo
COMMENT ON COLUMN public.turmas.dias_da_semana IS 'Dias da semana em que a turma tem aula: Segunda, Terça, Quarta, Quinta, Sexta, Sábado, Domingo';