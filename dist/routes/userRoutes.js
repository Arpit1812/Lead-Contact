"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.userRouter = void 0;
const express_1 = require("express");
const db_1 = require("../db");
const user_1 = require("../user");
exports.userRouter = (0, express_1.Router)();
exports.userRouter.post("/onboarding", user_1.requireUser, async (req, res) => {
    const { name, companyName, companyWebsite, companyLogo, competitors } = req.body;
    try {
        const user = await db_1.prisma.user.update({
            where: { id: req.userId },
            data: {
                name,
                companyName: companyName || null,
                companyWebsite: companyWebsite || null,
                companyLogo: companyLogo || null,
                competitors: Array.isArray(competitors) ? competitors : [],
                onboardingCompleted: true
            }
        });
        res.json({ user });
    }
    catch (err) {
        console.error("Onboarding error:", err);
        res.status(500).json({ detail: "Failed to save onboarding data" });
    }
});
exports.userRouter.get("/me", user_1.requireUser, async (req, res) => {
    try {
        const user = await db_1.prisma.user.findUnique({
            where: { id: req.userId }
        });
        res.json({ user });
    }
    catch (err) {
        console.error("GET /me error:", err);
        res.status(500).json({ detail: "Failed to fetch user data" });
    }
});
