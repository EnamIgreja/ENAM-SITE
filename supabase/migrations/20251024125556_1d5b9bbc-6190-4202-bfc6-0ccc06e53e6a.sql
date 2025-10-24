-- Remover políticas antigas que exigem autenticação
DROP POLICY IF EXISTS "Permitir upload de boletos" ON storage.objects;
DROP POLICY IF EXISTS "Permitir leitura de boletos" ON storage.objects;
DROP POLICY IF EXISTS "Permitir atualização de boletos" ON storage.objects;
DROP POLICY IF EXISTS "Permitir deleção de boletos" ON storage.objects;

-- Criar novas políticas permitindo acesso público
CREATE POLICY "Permitir upload de boletos público"
ON storage.objects
FOR INSERT
TO public
WITH CHECK (bucket_id = 'boletos-mensalidade');

CREATE POLICY "Permitir leitura de boletos público"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'boletos-mensalidade');

CREATE POLICY "Permitir atualização de boletos público"
ON storage.objects
FOR UPDATE
TO public
USING (bucket_id = 'boletos-mensalidade')
WITH CHECK (bucket_id = 'boletos-mensalidade');

CREATE POLICY "Permitir deleção de boletos público"
ON storage.objects
FOR DELETE
TO public
USING (bucket_id = 'boletos-mensalidade');