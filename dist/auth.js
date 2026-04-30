"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.auth = void 0;
require("dotenv/config");
const better_auth_1 = require("better-auth");
const pg_1 = require("pg");
const pool = new pg_1.Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
});
exports.auth = (0, better_auth_1.betterAuth)({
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
