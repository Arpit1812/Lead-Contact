require("dotenv").config();
const { Pool } = require("pg");

async function run() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });

  await pool.query(`
    ALTER TABLE "EmailLog"
    DROP CONSTRAINT IF EXISTS "EmailLog_userId_fkey"
  `);
  await pool.query(`
    ALTER TABLE "EmailLog"
    ADD CONSTRAINT "EmailLog_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE
  `);

  await pool.end();
  console.log("EmailLog.userId now references user.id.");
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
