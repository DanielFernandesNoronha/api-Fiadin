-- Script de Inserção Automática (Perfeito para Supabase)
-- A senha de ambos os usuários é "123456"

WITH inserted_dono AS (
  INSERT INTO usuarios (nome, email, senha, tipo, data_criacao, id_dono)
  VALUES (
      'Daniel Dono',
      'dono@fiadin.com.br',
      '$2b$10$0q8MWyDMkcw.Tsnt/sIshOV8zu1r8tyk3eHgwzpuyTjz7Xg41F0ju',
      'DONO'::tipo_usuario,
      NOW(),
      NULL
  ) RETURNING id
), inserted_funcionario AS (
  INSERT INTO usuarios (nome, email, senha, tipo, data_criacao, id_dono)
  SELECT 
      'João Funcionario',
      'funcionario@fiadin.com.br',
      '$2b$10$0q8MWyDMkcw.Tsnt/sIshOV8zu1r8tyk3eHgwzpuyTjz7Xg41F0ju',
      'FUNCIONARIO'::tipo_usuario,
      NOW(),
      CAST(id AS INTEGER)
  FROM inserted_dono
), inserted_clientes AS (
  INSERT INTO clientes (id, nome, telefone, endereco, criado_por, data_criacao, id_dono)
  SELECT
      '11111111-1111-1111-1111-111111111111'::uuid, 'Maria das Neves', '11999999999', 'Rua das Flores, 123', id, NOW(), CAST(id AS INTEGER)
  FROM inserted_dono
  UNION ALL
  SELECT
      '22222222-2222-2222-2222-222222222222'::uuid, 'José da Silva', '11988888888', 'Av. Brasil, 1500', id, NOW(), CAST(id AS INTEGER)
  FROM inserted_dono
)
INSERT INTO fiados (id, cliente_id, descricao, valor, status, registrado_por, data_criacao, data_quitacao, id_dono)
SELECT 
    '33333333-3333-3333-3333-333333333333'::uuid, '11111111-1111-1111-1111-111111111111'::uuid, 'Compra de Alimentos', 150.50, 'ABERTO'::status_fiado, id, NOW(), NULL::timestamp, CAST(id AS INTEGER)
FROM inserted_dono
UNION ALL
SELECT 
    '44444444-4444-4444-4444-444444444444'::uuid, '11111111-1111-1111-1111-111111111111'::uuid, 'Refrigerante e Salgados', 45.00, 'QUITADO'::status_fiado, id, NOW() - INTERVAL '2 days', NOW(), CAST(id AS INTEGER)
FROM inserted_dono
UNION ALL
SELECT 
    '55555555-5555-5555-5555-555555555555'::uuid, '22222222-2222-2222-2222-222222222222'::uuid, 'Cerveja e Churrasco', 210.00, 'ABERTO'::status_fiado, id, NOW(), NULL::timestamp, CAST(id AS INTEGER)
FROM inserted_dono;
