import "dotenv/config";
import { betterAuth } from "better-auth";
import { PostgresDialect } from "kysely";
import { Pool } from "pg";
import { env } from "../config/env";

function requireEnv(name: "DATABASE_URL" | "BETTER_AUTH_SECRET"): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is not configured`);
  }
  return value;
}

const databaseUrl = requireEnv("DATABASE_URL");
const secret = requireEnv("BETTER_AUTH_SECRET");

const trustedOrigins = Array.from(
  new Set([
    env.frontendUrl,
    env.backendUrl,
    "http://localhost:3000",
    "http://localhost:8000",
  ]),
);

const socialProviders =
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? {
      google: {
        clientId: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      },
    }
    : undefined;

const pool = new Pool({
  connectionString: databaseUrl,
  ssl: { rejectUnauthorized: false },
});

export const auth = betterAuth({
  database: {
    dialect: new PostgresDialect({ pool }),
    type: "postgres",
  },
  secret,
  baseURL: process.env.BETTER_AUTH_URL ?? "http://localhost:8000",
  trustedOrigins,
  emailAndPassword: {
    enabled: true,
  },
  socialProviders,
  advanced: {
    useSecureCookies: process.env.NODE_ENV === "production",
    crossSubdomainCookies: {
      enabled: false,
    },
    cookies: {
      state_cookie: {
        attributes: {
          sameSite: "none",
          secure: true,
        },
      },
    },
  },
});
