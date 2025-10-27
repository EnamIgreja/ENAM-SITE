-- Remover políticas existentes da tabela pagamentos
DROP POLICY IF EXISTS "Allow all access to pagamentos" ON pagamentos;

-- Criar políticas específicas para cada operação
CREATE POLICY "Permitir SELECT em pagamentos"
ON pagamentos
FOR SELECT
TO public
USING (true);

CREATE POLICY "Permitir INSERT em pagamentos"
ON pagamentos
FOR INSERT
TO public
WITH CHECK (true);

CREATE POLICY "Permitir UPDATE em pagamentos"
ON pagamentos
FOR UPDATE
TO public
USING (true)
WITH CHECK (true);

CREATE POLICY "Permitir DELETE em pagamentos"
ON pagamentos
FOR DELETE
TO public
USING (true);