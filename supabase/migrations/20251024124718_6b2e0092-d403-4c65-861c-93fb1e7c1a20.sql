-- Criar bucket para armazenar boletos (privado)
INSERT INTO storage.buckets (id, name, public) 
VALUES ('boletos-mensalidade', 'boletos-mensalidade', false)
ON CONFLICT (id) DO NOTHING;

-- Política: Permitir upload de boletos (usuários autenticados)
CREATE POLICY "Permitir upload de boletos"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'boletos-mensalidade');

-- Política: Permitir leitura de boletos (usuários autenticados)
CREATE POLICY "Permitir leitura de boletos"
ON storage.objects
FOR SELECT
TO authenticated
USING (bucket_id = 'boletos-mensalidade');

-- Política: Permitir atualização de boletos
CREATE POLICY "Permitir atualização de boletos"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'boletos-mensalidade')
WITH CHECK (bucket_id = 'boletos-mensalidade');

-- Política: Permitir deleção de boletos
CREATE POLICY "Permitir deleção de boletos"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'boletos-mensalidade');