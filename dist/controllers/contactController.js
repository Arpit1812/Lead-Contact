"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.contactController = void 0;
const contactService_1 = require("../services/contactService");
const http_1 = require("../utils/http");
exports.contactController = {
    async upload(req, res) {
        try {
            if (!req.file)
                return res.status(400).json({ detail: "CSV file is required" });
            const source = req.body.source || req.file.originalname;
            res.status(201).json(await contactService_1.contactService.upload(req.userId, source, req.file.buffer));
        }
        catch (error) {
            (0, http_1.sendError)(res, error);
        }
    },
    async list(req, res) {
        res.json(await contactService_1.contactService.list(req.userId, Number(req.query.page ?? 1), Number(req.query.page_size ?? 50)));
    },
    async delete(req, res) {
        try {
            res.json(await contactService_1.contactService.delete(req.userId, String(req.params.contact_id)));
        }
        catch (error) {
            (0, http_1.sendError)(res, error);
        }
    },
    async deleteBySource(req, res) {
        res.json(await contactService_1.contactService.deleteBySource(req.userId, String(req.params.source)));
    },
    async stats(req, res) {
        res.json(await contactService_1.contactService.stats(req.userId));
    },
    async uploads(req, res) {
        res.json(await contactService_1.contactService.uploads(req.userId));
    },
    async bySource(req, res) {
        res.json(await contactService_1.contactService.listBySource(req.userId, String(req.params.source), Number(req.query.page ?? 1), Number(req.query.page_size ?? 50)));
    },
};
