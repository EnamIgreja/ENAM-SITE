-- Criar tabela de turmas
CREATE TABLE public.turmas (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  nome TEXT NOT NULL,
  modalidade TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Criar tabela de alunos
CREATE TABLE public.alunos (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  nome_aluno TEXT NOT NULL,
  nome_responsavel TEXT,
  maior_de_idade BOOLEAN NOT NULL DEFAULT false,
  telefone_celular TEXT,
  turma_id UUID REFERENCES public.turmas(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Criar tabela de pagamentos
CREATE TABLE public.pagamentos (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  aluno_id UUID NOT NULL REFERENCES public.alunos(id) ON DELETE CASCADE,
  mes_referencia DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'pendente',
  valor NUMERIC(10, 2) NOT NULL DEFAULT 100.00,
  boleto_url TEXT,
  data_vencimento DATE,
  comprovante_url TEXT,
  data_pagamento DATE,
  valor_pago NUMERIC(10, 2),
  nome_pagador TEXT,
  data_recebimento DATE,
  valor_recebido NUMERIC(10, 2),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Criar tabela caixa (livro caixa)
CREATE TABLE public.caixa (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tipo_movimento TEXT NOT NULL CHECK (tipo_movimento IN ('ENTRADA', 'SAIDA')),
  valor NUMERIC(10, 2) NOT NULL,
  data_movimento DATE NOT NULL,
  descricao TEXT NOT NULL,
  pagador TEXT,
  mes_caixa INTEGER NOT NULL,
  ano_caixa INTEGER NOT NULL,
  pagamento_id UUID REFERENCES public.pagamentos(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Criar tabela livro_caixa (compatibilidade com código existente)
CREATE TABLE public.livro_caixa (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  nome_pagador TEXT NOT NULL,
  mes_referencia INTEGER NOT NULL,
  ano_referencia INTEGER NOT NULL,
  aluno_id UUID NOT NULL REFERENCES public.alunos(id) ON DELETE CASCADE,
  forma_pagamento TEXT NOT NULL,
  valor NUMERIC(10, 2) NOT NULL,
  data_registro TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Habilitar RLS
ALTER TABLE public.turmas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alunos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pagamentos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.caixa ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.livro_caixa ENABLE ROW LEVEL SECURITY;

-- Políticas públicas (permitir acesso total por enquanto - ajustar conforme necessário)
CREATE POLICY "Allow all access to turmas" ON public.turmas FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access to alunos" ON public.alunos FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access to pagamentos" ON public.pagamentos FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access to caixa" ON public.caixa FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access to livro_caixa" ON public.livro_caixa FOR ALL USING (true) WITH CHECK (true);

-- Criar índices para melhor performance
CREATE INDEX idx_pagamentos_aluno_mes ON public.pagamentos(aluno_id, mes_referencia);
CREATE INDEX idx_caixa_mes_ano ON public.caixa(mes_caixa, ano_caixa);
CREATE INDEX idx_livro_caixa_mes_ano ON public.livro_caixa(mes_referencia, ano_referencia);

-- Trigger para atualizar updated_at
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_pagamentos_updated_at
BEFORE UPDATE ON public.pagamentos
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();