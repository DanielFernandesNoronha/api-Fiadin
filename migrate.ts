import 'dotenv/config';
import { query } from './src/util/database';

async function migrate() {
  console.log('Iniciando migração de multi-tenancy...');

  try {
    // 1. Tabela usuarios: Adicionar id_dono
    await query(`ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS id_dono INT REFERENCES usuarios(id) ON DELETE CASCADE;`);
    console.log('Adicionado id_dono na tabela usuarios');

    // 2. Tabela clientes: Adicionar id_dono
    // Antes, deletamos todos os registros para poder definir NOT NULL (como o banco foi recém zerado não tem problema)
    await query(`DELETE FROM clientes;`);
    await query(`ALTER TABLE clientes ADD COLUMN IF NOT EXISTS id_dono INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE;`);
    console.log('Adicionado id_dono na tabela clientes');

    // 3. Tabela fiados: Adicionar id_dono
    await query(`DELETE FROM fiados;`);
    await query(`ALTER TABLE fiados ADD COLUMN IF NOT EXISTS id_dono INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE;`);
    console.log('Adicionado id_dono na tabela fiados');

    // 4. Tabela logs: Adicionar id_dono
    await query(`DELETE FROM logs;`);
    await query(`ALTER TABLE logs ADD COLUMN IF NOT EXISTS id_dono INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE;`);
    console.log('Adicionado id_dono na tabela logs');

    console.log('✅ Migração concluída com sucesso!');
  } catch (err) {
    console.error('❌ Erro na migração:', err);
  }

  process.exit(0);
}

migrate();
