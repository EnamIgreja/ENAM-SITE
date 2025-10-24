-- Adicionar status 'ausente' aos pagamentos
-- Primeiro, vamos adicionar uma constraint de check para os status válidos
ALTER TABLE pagamentos DROP CONSTRAINT IF EXISTS pagamentos_status_check;

ALTER TABLE pagamentos
ADD CONSTRAINT pagamentos_status_check 
CHECK (status IN ('pendente', 'pago_boleto', 'pago_pix', 'ausente'));