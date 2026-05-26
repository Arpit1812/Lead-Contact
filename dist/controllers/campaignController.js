"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.campaignController = void 0;
const zod_1 = require("zod");
const campaignService_1 = require("../services/campaignService");
const http_1 = require("../utils/http");
exports.campaignController = {
    async send(req, res) {
        try {
            const body = zod_1.z
                .object({
                csv_source: zod_1.z.string(),
                steps: zod_1.z.array(zod_1.z.object({
                    step_number: zod_1.z.number(),
                    delay_days: zod_1.z.number().min(0),
                    channel: zod_1.z.string().default("email"),
                    template_id: zod_1.z.string(),
                })).min(1),
                provider_id: zod_1.z.string().nullable().optional(),
                prompt_id: zod_1.z.string().nullable().optional(),
                name: zod_1.z.string().optional(),
                auto_reply_enabled: zod_1.z.boolean().optional(),
                max_replies_per_thread: zod_1.z.number().optional(),
                invite_url: zod_1.z.string().nullable().optional(),
            })
                .parse(req.body);
            res.json(await campaignService_1.campaignService.send(req.userId, body));
        }
        catch (error) {
            (0, http_1.sendError)(res, error);
        }
    },
    async list(req, res) {
        const page = Number(req.query.page ?? 1);
        const pageSize = Number(req.query.page_size ?? 50);
        const status = req.query.status ? String(req.query.status) : undefined;
        res.json(await campaignService_1.campaignService.list(req.userId, page, pageSize, status));
    },
    async create(req, res) {
        try {
            const body = zod_1.z.object({ name: zod_1.z.string(), csv_source: zod_1.z.string().optional(), template_id: zod_1.z.string().optional(), prompt_id: zod_1.z.string().optional() }).parse(req.body);
            res.status(201).json(await campaignService_1.campaignService.createDraft(req.userId, body));
        }
        catch (error) {
            (0, http_1.sendError)(res, error);
        }
    },
    async logs(req, res) {
        const page = Number(req.query.page ?? 1);
        const pageSize = Number(req.query.page_size ?? 20);
        const status = req.query.status ? String(req.query.status) : undefined;
        res.json(await campaignService_1.campaignService.logs(req.userId, page, pageSize, status));
    },
    async detail(req, res) {
        try {
            res.json(await campaignService_1.campaignService.detail(req.userId, String(req.params.campaign_id)));
        }
        catch (error) {
            (0, http_1.sendError)(res, error);
        }
    },
    async preview(req, res) {
        try {
            const body = zod_1.z.object({ csv_source: zod_1.z.string(), template_id: zod_1.z.string() }).parse(req.body);
            res.json(await campaignService_1.campaignService.preview(req.userId, body));
        }
        catch (error) {
            (0, http_1.sendError)(res, error);
        }
    },
    async stats(req, res) {
        try {
            res.json(await campaignService_1.campaignService.stats(req.userId, String(req.params.campaign_id)));
        }
        catch (error) {
            (0, http_1.sendError)(res, error);
        }
    },
    async emails(req, res) {
        const page = Number(req.query.page ?? 1);
        const pageSize = Number(req.query.page_size ?? 20);
        res.json(await campaignService_1.campaignService.logs(req.userId, page, pageSize, undefined, String(req.params.campaign_id)));
    },
    async getAutoReply(req, res) {
        try {
            res.json(await campaignService_1.campaignService.getAutoReply(req.userId, String(req.params.campaign_id)));
        }
        catch (error) {
            (0, http_1.sendError)(res, error);
        }
    },
    async updateAutoReply(req, res) {
        try {
            const body = zod_1.z
                .object({
                enabled: zod_1.z.boolean().optional(),
                subject: zod_1.z.string().optional(),
                body: zod_1.z.string().optional(),
                max_replies: zod_1.z.number().optional(),
                prompt_id: zod_1.z.string().nullable().optional(),
            })
                .parse(req.body);
            res.json(await campaignService_1.campaignService.updateAutoReply(req.userId, String(req.params.campaign_id), body));
        }
        catch (error) {
            (0, http_1.sendError)(res, error);
        }
    },
    async queueAutoReply(_req, res) {
        res.json({ success: true, queued: true });
    },
    async conversations(req, res) {
        try {
            const page = Number(req.query.page ?? 1);
            const pageSize = Number(req.query.page_size ?? 20);
            res.json(await campaignService_1.campaignService.conversations(req.userId, String(req.params.campaign_id), page, pageSize));
        }
        catch (error) {
            (0, http_1.sendError)(res, error);
        }
    },
    async conversationDetail(req, res) {
        try {
            res.json(await campaignService_1.campaignService.conversationDetail(req.userId, String(req.params.campaign_id), String(req.params.conversation_id)));
        }
        catch (error) {
            (0, http_1.sendError)(res, error);
        }
    },
    async steps(req, res) {
        try {
            res.json(await campaignService_1.campaignService.steps(req.userId, String(req.params.campaign_id)));
        }
        catch (error) {
            (0, http_1.sendError)(res, error);
        }
    },
    async enrollments(req, res) {
        try {
            res.json(await campaignService_1.campaignService.enrollmentStats(req.userId, String(req.params.campaign_id)));
        }
        catch (error) {
            (0, http_1.sendError)(res, error);
        }
    },
};
