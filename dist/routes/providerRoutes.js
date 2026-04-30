"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.providerRouter = void 0;
const express_1 = require("express");
const providerRepository_1 = require("../repositories/providerRepository");
const user_1 = require("../user");
exports.providerRouter = (0, express_1.Router)();
exports.providerRouter.get("/providers", user_1.requireUser, async (req, res) => {
    res.json({ providers: await providerRepository_1.providerRepository.listForUser(req.userId) });
});
