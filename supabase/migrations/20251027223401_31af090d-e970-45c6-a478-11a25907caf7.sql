-- Criar bucket para boletos de mensalidade
INSERT INTO storage.buckets (id, name, public)
VALUES ('boletos-mensalidade', 'boletos-mensalidade', true);

-- Permitir que qualquer pessoa autenticada faça upload de boletos
CREATE POLICY "Permitir upload de boletos"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'boletos-mensalidade');

-- Permitir que qualquer pessoa visualize os boletos (bucket público)
CREATE POLICY "Permitir visualização de boletos"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'boletos-mensalidade');

-- Permitir atualização de boletos
CREATE POLICY "Permitir atualização de boletos"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'boletos-mensalidade');

-- Permitir exclusão de boletos
CREATE POLICY "Permitir exclusão de boletos"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'boletos-mensalidade');