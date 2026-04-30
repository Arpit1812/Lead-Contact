require("dotenv").config();
const { Pool } = require("pg");

async function run() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });

  const tables = await pool.query(
    "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name",
  );

  for (const { table_name: tableName } of tables.rows) {
    const columns = await pool.query(
      `
        SELECT column_name, data_type, is_nullable, column_default
        FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = $1
        ORDER BY ordinal_position
      `,
      [tableName],
    );
    const count = await pool.query(`SELECT COUNT(*)::int AS count FROM "${tableName}"`);

    console.log(`\nTABLE ${tableName} (${count.rows[0].count} rows)`);
    for (const column of columns.rows) {
      console.log(
        `- ${column.column_name}: ${column.data_type}, nullable=${column.is_nullable}, default=${column.column_default ?? ""}`,
      );
    }
  }

  const fks = await pool.query(`
    SELECT
      tc.table_name,
      kcu.column_name,
      ccu.table_name AS foreign_table_name,
      ccu.column_name AS foreign_column_name,
      tc.constraint_name
    FROM information_schema.table_constraints AS tc
    JOIN information_schema.key_column_usage AS kcu
      ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
    JOIN information_schema.constraint_column_usage AS ccu
      ON ccu.constraint_name = tc.constraint_name AND ccu.table_schema = tc.table_schema
    WHERE tc.constraint_type = 'FOREIGN KEY' AND tc.table_schema = 'public'
    ORDER BY tc.table_name, kcu.column_name
  `);

  console.log("\nFOREIGN KEYS");
  for (const fk of fks.rows) {
    console.log(
      `- ${fk.table_name}.${fk.column_name} -> ${fk.foreign_table_name}.${fk.foreign_column_name} (${fk.constraint_name})`,
    );
  }

  await pool.end();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
