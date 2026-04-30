import "dotenv/config";
import { betterAuth } from "better-auth";
import { Pool } from "pg";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

export const auth = betterAuth({
  database: pool,
  secret: process.env.BETTER_AUTH_SECRET ?? "replace-with-32-char-secret-key-immediately",
  baseURL: process.env.BETTER_AUTH_URL ?? "http://127.0.0.1:8000",
  trustedOrigins: [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:8000",
    "http://127.0.0.1:8000",
  ],
  emailAndPassword: {
    enabled: true,
  },
});

