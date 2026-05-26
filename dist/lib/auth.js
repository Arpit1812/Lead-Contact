"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.auth = void 0;
require("dotenv/config");
const better_auth_1 = require("better-auth");
const kysely_1 = require("kysely");
const pg_1 = require("pg");
const env_1 = require("../config/env");
function requireEnv(name) {
    const value = process.env[name];
    if (!value) {
        throw new Error(`${name} is not configured`);
    }
    return value;
}
const databaseUrl = requireEnv("DATABASE_URL");
const secret = requireEnv("BETTER_AUTH_SECRET");
const trustedOrigins = Array.from(new Set([
    env_1.env.frontendUrl,
    env_1.env.backendUrl,
    "http://localhost:3000",
    "http://localhost:8000",
]));
const socialProviders = process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? {
        google: {
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        },
    }
    : undefined;
const pool = new pg_1.Pool({
    connectionString: databaseUrl,
    ssl: { rejectUnauthorized: false },
});
exports.auth = (0, better_auth_1.betterAuth)({
    database: {
        dialect: new kysely_1.PostgresDialect({ pool }),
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
    },
});
