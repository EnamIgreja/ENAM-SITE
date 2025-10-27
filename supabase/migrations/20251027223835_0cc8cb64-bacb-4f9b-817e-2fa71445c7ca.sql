-- Remover políticas existentes do storage
DROP POLICY IF EXISTS "Permitir upload de boletos" ON storage.objects;
DROP POLICY IF EXISTS "Permitir visualização de boletos" ON storage.objects;
DROP POLICY IF EXISTS "Permitir atualização de boletos" ON storage.objects;
DROP POLICY IF EXISTS "Permitir exclusão de boletos" ON storage.objects;

-- Criar políticas públicas para o bucket de boletos (sem necessidade de autenticação)
CREATE POLICY "Permitir upload público de boletos"
ON storage.objects
FOR INSERT
TO public
WITH CHECK (bucket_id = 'boletos-mensalidade');

CREATE POLICY "Permitir visualização pública de boletos"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'boletos-mensalidade');

CREATE POLICY "Permitir atualização pública de boletos"
ON storage.objects
FOR UPDATE
TO public
USING (bucket_id = 'boletos-mensalidade')
WITH CHECK (bucket_id = 'boletos-mensalidade');

CREATE POLICY "Permitir exclusão pública de boletos"
ON storage.objects
FOR DELETE
TO public
USING (bucket_id = 'boletos-mensalidade');