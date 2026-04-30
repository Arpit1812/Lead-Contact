"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.templateController = void 0;
const zod_1 = require("zod");
const templateService_1 = require("../services/templateService");
const http_1 = require("../utils/http");
exports.templateController = {
    async create(req, res) {
        const body = zod_1.z.object({ name: zod_1.z.string(), subject: zod_1.z.string(), body: zod_1.z.string() }).parse(req.body);
        res.status(201).json(await templateService_1.templateService.create(req.userId, body));
    },
    async list(req, res) {
        res.json(await templateService_1.templateService.list(req.userId, Number(req.query.page ?? 1), Number(req.query.page_size ?? 50)));
    },
    async get(req, res) {
        try {
            res.json(await templateService_1.templateService.get(req.userId, String(req.params.template_id)));
        }
        catch (error) {
            (0, http_1.sendError)(res, error);
        }
    },
    async update(req, res) {
        try {
            const body = zod_1.z.object({ name: zod_1.z.string().optional(), subject: zod_1.z.string().optional(), body: zod_1.z.string().optional() }).parse(req.body);
            res.json(await templateService_1.templateService.update(req.userId, String(req.params.template_id), body));
        }
        catch (error) {
            (0, http_1.sendError)(res, error);
        }
    },
    async delete(req, res) {
        try {
            res.json(await templateService_1.templateService.delete(req.userId, String(req.params.template_id)));
        }
        catch (error) {
            (0, http_1.sendError)(res, error);
        }
    },
    async preview(req, res) {
        try {
            const variables = (req.body?.sample_data ?? req.body?.variables ?? {});
            res.json(await templateService_1.templateService.preview(req.userId, String(req.params.template_id), variables));
        }
        catch (error) {
            (0, http_1.sendError)(res, error);
        }
    },
};
