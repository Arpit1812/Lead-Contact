require("dotenv").config();
const { Pool } = require("pg");

const appTables = ["Campaign", "Contact", "Prompt", "Provider", "Template"];

async function run() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const hasShadowUser = await client.query(`
      SELECT EXISTS (
        SELECT 1
        FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = 'User'
      ) AS exists
    `);

    if (hasShadowUser.rows[0].exists) {
      await client.query(`
        INSERT INTO "user" ("id", "name", "email", "emailVerified", "createdAt", "updatedAt")
        SELECT
          u."id",
          COALESCE(NULLIF(u."name", ''), NULLIF(u."email", ''), u."id") AS "name",
          COALESCE(
            NULLIF(u."email", ''),
            CASE WHEN u."id" LIKE '%@%' THEN u."id" ELSE u."id" || '@legacy.local' END
          ) AS "email",
          false AS "emailVerified",
          u."createdAt",
          u."updatedAt"
        FROM "User" u
        ON CONFLICT ("id") DO NOTHING
      `);
    }

    for (const table of appTables) {
      await client.query(`
        INSERT INTO "user" ("id", "name", "email", "emailVerified", "createdAt", "updatedAt")
        SELECT DISTINCT
          t."userId",
          t."userId",
          CASE WHEN t."userId" LIKE '%@%' THEN t."userId" ELSE t."userId" || '@legacy.local' END,
          false,
          CURRENT_TIMESTAMP,
          CURRENT_TIMESTAMP
        FROM "${table}" t
        LEFT JOIN "user" u ON u."id" = t."userId"
        WHERE u."id" IS NULL
        ON CONFLICT ("id") DO NOTHING
      `);
    }

    for (const table of appTables) {
      await client.query(`ALTER TABLE "${table}" DROP CONSTRAINT IF EXISTS "${table}_userId_fkey"`);
      await client.query(`
        ALTER TABLE "${table}"
        ADD CONSTRAINT "${table}_userId_fkey"
        FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE
      `);
    }

    if (hasShadowUser.rows[0].exists) {
      await client.query('DROP TABLE "User"');
    }

    await client.query("COMMIT");
    console.log("Migrated app tables to Better Auth user table.");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
