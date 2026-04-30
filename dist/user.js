"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requestHeaders = requestHeaders;
exports.requireUser = requireUser;
const db_1 = require("./db");
const auth_1 = require("./auth");
function requestHeaders(req) {
    const headers = new Headers();
    for (const [key, value] of Object.entries(req.headers)) {
        if (Array.isArray(value)) {
            for (const item of value)
                headers.append(key, item);
        }
        else if (typeof value === "string") {
            headers.set(key, value);
        }
    }
    return headers;
}
async function requireUser(req, res, next) {
    try {
        const session = await auth_1.auth.api.getSession({ headers: requestHeaders(req) });
        if (session?.user?.id) {
            req.userId = session.user.id;
            await (0, db_1.ensureUser)(req.userId);
            next();
            return;
        }
        const userId = req.header("X-User-Id");
        if (!userId) {
            res.status(401).json({ detail: "Authentication required" });
            return;
        }
        await (0, db_1.ensureUser)(userId);
        req.userId = userId;
        next();
    }
    catch (_err) {
        res.status(401).json({ detail: "Authentication required" });
    }
}
