require("dotenv").config();
const { Pool } = require("pg");

async function run() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });
  const result = await pool.query(
    "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name IN ('user','session','account','verification') ORDER BY table_name",
  );
  console.log(JSON.stringify(result.rows));
  await pool.end();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
