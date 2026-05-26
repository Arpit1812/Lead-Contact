"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.app = void 0;
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const express_1 = __importDefault(require("express"));
const env_1 = require("./config/env");
const zod_1 = require("zod");
const auth_1 = require("./auth");
const authRoutes_1 = require("./routes/authRoutes");
const providerRoutes_1 = require("./routes/providerRoutes");
const contactRoutes_1 = require("./routes/contactRoutes");
const templateRoutes_1 = require("./routes/templateRoutes");
const promptRoutes_1 = require("./routes/promptRoutes");
const campaignRoutes_1 = require("./routes/campaignRoutes");
const calendarRoutes_1 = require("./routes/calendarRoutes");
const internalRoutes_1 = require("./routes/internalRoutes");
const triggerWebhooks_1 = require("./webhooks/triggerWebhooks");
const userRoutes_1 = require("./routes/userRoutes");
dotenv_1.default.config();
exports.app = (0, express_1.default)();
exports.app.use((0, cors_1.default)({
    origin: [env_1.env.frontendUrl, "https://lead-contact-frontend.vercel.app", "http://localhost:3000"].filter(Boolean),
    credentials: true,
}));
if (process.env.NODE_ENV !== "test") {
    const allowedOrigins = [env_1.env.frontendUrl, "https://lead-contact-frontend.vercel.app", "http://localhost:3000"].filter(Boolean);
    exports.app.all("/api/auth/*splat", (req, res, next) => {
        const origin = req.headers.origin;
        if (origin && allowedOrigins.includes(origin)) {
            res.setHeader("Access-Control-Allow-Origin", origin);
            res.setHeader("Access-Control-Allow-Credentials", "true");
            res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
            res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
        }
        if (req.method === "OPTIONS") {
            res.status(204).end();
            return;
        }
        next();
    }, async (req, res) => {
        const { toNodeHandler } = await Promise.resolve().then(() => __importStar(require("better-auth/node")));
        return toNodeHandler(auth_1.auth)(req, res);
    });
}
exports.app.use(express_1.default.json({ limit: "5mb" }));
exports.app.get("/", (_req, res) => {
    res.json({ message: "Lead Contact API", backend: "node-ts", status: "running" });
});
exports.app.get("/health", (_req, res) => {
    res.json({ status: "healthy" });
});
exports.app.use("/api", authRoutes_1.authRouter);
exports.app.use("/api", providerRoutes_1.providerRouter);
exports.app.use("/api", contactRoutes_1.contactRouter);
exports.app.use("/api", templateRoutes_1.templateRouter);
exports.app.use("/api", promptRoutes_1.promptRouter);
exports.app.use("/api", campaignRoutes_1.campaignRouter);
exports.app.use("/api", calendarRoutes_1.calendarRouter);
exports.app.use("/api", internalRoutes_1.internalRouter);
exports.app.use("/api", userRoutes_1.userRouter);
exports.app.use("/api", triggerWebhooks_1.triggerWebhookRouter);
exports.app.use((err, _req, res, _next) => {
    if (err instanceof zod_1.ZodError) {
        res.status(400).json({ detail: err.issues.map((i) => i.message).join(", ") });
        return;
    }
    console.error(err);
    res.status(500).json({ detail: "Internal server error" });
});
