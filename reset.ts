import 'dotenv/config';
import { query } from './src/util/database';

async function resetDB() {
  console.log('Deletando todos os usuários do banco...');
  await query('DELETE FROM usuarios');
  console.log('Banco de dados zerado! Agora você pode criar o primeiro dono novamente.');
  process.exit(0);
}

resetDB().catch(console.error);
