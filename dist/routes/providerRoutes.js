"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.providerRouter = void 0;
const express_1 = require("express");
const providerRepository_1 = require("../repositories/providerRepository");
const user_1 = require("../user");
const http_1 = require("../utils/http");
exports.providerRouter = (0, express_1.Router)();
exports.providerRouter.get("/providers", user_1.requireUser, async (req, res) => {
    res.json({ providers: await providerRepository_1.providerRepository.listForUser(req.userId) });
});
exports.providerRouter.delete("/providers/:id", user_1.requireUser, async (req, res) => {
    try {
        const { count } = await providerRepository_1.providerRepository.deleteProvider(req.userId, String(req.params.id));
        if (count === 0)
            throw new http_1.HttpError(404, "Provider not found");
        res.json({ success: true });
    }
    catch (error) {
        (0, http_1.sendError)(res, error);
    }
});
