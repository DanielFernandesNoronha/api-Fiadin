const { Client } = require('pg');

async function getEnums() {
  const client = new Client({
    connectionString: 'postgresql://postgres.vkdtsshycfjrdpfvgpqn:do3im4o34i3un@aws-1-sa-east-1.pooler.supabase.com:5432/postgres'
  });

  await client.connect();

  const res = await client.query(`
    SELECT t.typname, e.enumlabel
    FROM pg_type t 
    JOIN pg_enum e on t.oid = e.enumtypid  
    JOIN pg_catalog.pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public';
  `);
  
  console.table(res.rows);

  await client.end();
}

getEnums().catch(console.error);
