"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.calendarController = void 0;
const zod_1 = require("zod");
const calendarService_1 = require("../services/calendarService");
const http_1 = require("../utils/http");
exports.calendarController = {
    async connect(req, res) {
        try {
            const body = zod_1.z.object({ api_key: zod_1.z.string(), event_type_id: zod_1.z.number().nullable().optional() }).parse(req.body);
            res.json(await calendarService_1.calendarService.connect(req.userId, body));
        }
        catch (error) {
            (0, http_1.sendError)(res, error);
        }
    },
    async status(req, res) {
        res.json(await calendarService_1.calendarService.status(req.userId));
    },
    async toggleTools(req, res) {
        try {
            const body = zod_1.z.object({ enabled: zod_1.z.boolean() }).parse(req.body);
            res.json(await calendarService_1.calendarService.toggleTools(req.userId, body.enabled));
        }
        catch (error) {
            (0, http_1.sendError)(res, error);
        }
    },
    async eventTypes(req, res) {
        try {
            res.json(await calendarService_1.calendarService.eventTypes(req.userId));
        }
        catch (error) {
            (0, http_1.sendError)(res, error);
        }
    },
    async availability(req, res) {
        try {
            res.json(await calendarService_1.calendarService.availability(req.userId, Number(req.query.days ?? 7), String(req.query.timezone ?? "UTC")));
        }
        catch (error) {
            (0, http_1.sendError)(res, error);
        }
    },
    async book(req, res) {
        try {
            res.json(await calendarService_1.calendarService.book(req.userId, req.body));
        }
        catch (error) {
            (0, http_1.sendError)(res, error);
        }
    },
    async updateEventType(req, res) {
        try {
            const body = zod_1.z.object({ event_type_id: zod_1.z.number().optional(), event_type_slug: zod_1.z.string().optional(), event_type_name: zod_1.z.string().optional() }).parse(req.body);
            res.json(await calendarService_1.calendarService.updateEventType(req.userId, body));
        }
        catch (error) {
            (0, http_1.sendError)(res, error);
        }
    },
    async disconnect(req, res) {
        res.json(await calendarService_1.calendarService.disconnect(req.userId));
    },
};
