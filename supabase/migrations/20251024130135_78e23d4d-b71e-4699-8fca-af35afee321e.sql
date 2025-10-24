-- Tornar o bucket boletos-mensalidade público para permitir acesso via URL pública
UPDATE storage.buckets 
SET public = true 
WHERE id = 'boletos-mensalidade';