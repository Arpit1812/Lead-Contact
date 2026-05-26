"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.internalController = void 0;
const internalWorkerService_1 = require("../services/internalWorkerService");
const calendarService_1 = require("../services/calendarService");
const http_1 = require("../utils/http");
exports.internalController = {
    async emailLogs(req, res) {
        res.json(await internalWorkerService_1.internalWorkerService.createEmailLog(req.body));
    },
    async autoReplyCampaigns(req, res) {
        res.json(await internalWorkerService_1.internalWorkerService.autoReplyCampaigns(String(req.query.user_id ?? "")));
    },
    async conversations(req, res) {
        res.json(await internalWorkerService_1.internalWorkerService.conversations(String(req.params.campaign_id)));
    },
    async messageExists(req, res) {
        res.json(await internalWorkerService_1.internalWorkerService.messageExists(String(req.params.gmail_message_id)));
    },
    async recordReply(req, res) {
        res.json(await internalWorkerService_1.internalWorkerService.recordReply(req.body));
    },
    async recordAutoReply(req, res) {
        res.json(await internalWorkerService_1.internalWorkerService.recordAutoReply(req.body));
    },
    async usersWithAutoReply(_req, res) {
        res.json(await internalWorkerService_1.internalWorkerService.usersWithAutoReply());
    },
    async conversationHistory(req, res) {
        try {
            res.json(await internalWorkerService_1.internalWorkerService.conversationHistory(String(req.params.conversation_id)));
        }
        catch (error) {
            (0, http_1.sendError)(res, error);
        }
    },
    async calendarAvailability(req, res) {
        try {
            res.json(await calendarService_1.calendarService.availability(String(req.params.user_id), Number(req.query.days ?? 7), String(req.query.timezone ?? "UTC")));
        }
        catch (error) {
            (0, http_1.sendError)(res, error);
        }
    },
    async bookMeeting(req, res) {
        try {
            res.json(await calendarService_1.calendarService.book(String(req.body?.user_id), req.body));
        }
        catch (error) {
            (0, http_1.sendError)(res, error);
        }
    },
};
