"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.promptController = void 0;
const zod_1 = require("zod");
const promptService_1 = require("../services/promptService");
const http_1 = require("../utils/http");
const promptBody = zod_1.z.object({
    name: zod_1.z.string().optional(),
    description: zod_1.z.string().nullable().optional(),
    prompt_text: zod_1.z.string().optional(),
    content: zod_1.z.string().optional(),
    is_default: zod_1.z.boolean().optional(),
});
exports.promptController = {
    async systemDefault(req, res) {
        res.json(await promptService_1.promptService.systemDefault(req.header("X-User-Id")));
    },
    async create(req, res) {
        const body = promptBody.extend({ name: zod_1.z.string() }).parse(req.body);
        res.status(201).json(await promptService_1.promptService.create(req.userId, body));
    },
    async list(req, res) {
        res.json(await promptService_1.promptService.list(req.userId, Number(req.query.page ?? 1), Number(req.query.page_size ?? 50)));
    },
    async get(req, res) {
        try {
            res.json(await promptService_1.promptService.get(req.userId, String(req.params.prompt_id)));
        }
        catch (error) {
            (0, http_1.sendError)(res, error);
        }
    },
    async update(req, res) {
        try {
            res.json(await promptService_1.promptService.update(req.userId, String(req.params.prompt_id), promptBody.parse(req.body)));
        }
        catch (error) {
            (0, http_1.sendError)(res, error);
        }
    },
    async setDefault(req, res) {
        try {
            res.json(await promptService_1.promptService.setDefault(req.userId, String(req.params.prompt_id)));
        }
        catch (error) {
            (0, http_1.sendError)(res, error);
        }
    },
    async delete(req, res) {
        try {
            res.json(await promptService_1.promptService.delete(req.userId, String(req.params.prompt_id)));
        }
        catch (error) {
            (0, http_1.sendError)(res, error);
        }
    },
    async test(req, res) {
        try {
            const body = zod_1.z
                .object({
                user_message: zod_1.z.string().optional(),
                prompt_text: zod_1.z.string().optional(),
                cal_tools_enabled: zod_1.z.boolean().optional(),
                invite_url: zod_1.z.string().optional(),
                conversation_history: zod_1.z
                    .array(zod_1.z.object({ role: zod_1.z.string(), content: zod_1.z.string() }))
                    .optional(),
            })
                .parse(req.body ?? {});
            res.json(await promptService_1.promptService.test(req.userId, body));
        }
        catch (error) {
            (0, http_1.sendError)(res, error);
        }
    },
};
