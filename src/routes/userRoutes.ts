import { Router } from "express";
import { prisma } from "../db";
import { requireUser, type UserRequest } from "../user";

export const userRouter = Router();

userRouter.post("/onboarding", requireUser, async (req: UserRequest, res) => {
    const { name, companyName, companyWebsite, companyLogo, competitors } = req.body;

    try {
        const user = await prisma.user.update({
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
    } catch (err) {
        console.error("Onboarding error:", err);
        res.status(500).json({ detail: "Failed to save onboarding data" });
    }
});

userRouter.get("/me", requireUser, async (req: UserRequest, res) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.userId }
        });
        res.json({ user });
    } catch (err) {
        console.error("GET /me error:", err);
        res.status(500).json({ detail: "Failed to fetch user data" });
    }
});
