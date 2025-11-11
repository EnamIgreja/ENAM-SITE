-- Criar tabela de eventos
CREATE TABLE public.eventos (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  nome_evento TEXT NOT NULL,
  data_evento DATE NOT NULL,
  status_evento TEXT NOT NULL DEFAULT 'Em Andamento',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Criar tabela de transações de eventos
CREATE TABLE public.transacoes_eventos (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  evento_id UUID NOT NULL REFERENCES public.eventos(id) ON DELETE CASCADE,
  data_transacao DATE NOT NULL,
  descricao TEXT NOT NULL,
  tipo_transacao TEXT NOT NULL CHECK (tipo_transacao IN ('Entrada', 'Saída')),
  valor NUMERIC NOT NULL CHECK (valor >= 0),
  observacoes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Criar índices para melhor performance
CREATE INDEX idx_transacoes_eventos_evento_id ON public.transacoes_eventos(evento_id);
CREATE INDEX idx_transacoes_eventos_data ON public.transacoes_eventos(data_transacao);

-- Habilitar RLS
ALTER TABLE public.eventos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transacoes_eventos ENABLE ROW LEVEL SECURITY;

-- Políticas de acesso para eventos
CREATE POLICY "Allow all access to eventos" 
ON public.eventos 
FOR ALL 
USING (true) 
WITH CHECK (true);

-- Políticas de acesso para transações de eventos
CREATE POLICY "Allow all access to transacoes_eventos" 
ON public.transacoes_eventos 
FOR ALL 
USING (true) 
WITH CHECK (true);

-- Trigger para atualizar updated_at em eventos
CREATE TRIGGER update_eventos_updated_at
BEFORE UPDATE ON public.eventos
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();