-- FASE 1 e 2: Configuração de Segurança e Estrutura de Dados

-- 1. Adicionar papel 'professor' ao enum app_role (em transação separada)
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_enum e ON t.oid = e.enumtypid WHERE t.typname = 'app_role' AND e.enumlabel = 'professor') THEN
    ALTER TYPE public.app_role ADD VALUE 'professor';
  END IF;
END $$;