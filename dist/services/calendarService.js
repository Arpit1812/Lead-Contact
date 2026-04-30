"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.calendarService = void 0;
const calcomClient_1 = require("../integrations/calcomClient");
const calendarRepository_1 = require("../repositories/calendarRepository");
const http_1 = require("../utils/http");
function disconnected(userId) {
    return {
        connected: false,
        username: userId,
        event_type_id: null,
        event_type_slug: null,
        event_type_name: null,
        cal_tools_enabled: false,
    };
}
function serialize(connection, userId) {
    if (!connection)
        return disconnected(userId);
    return {
        connected: true,
        username: connection.username ?? userId,
        event_type_id: connection.eventTypeId,
        event_type_slug: connection.eventTypeSlug,
        event_type_name: connection.eventTypeName,
        cal_tools_enabled: connection.calToolsEnabled,
    };
}
function pickEventType(eventTypes, requestedId) {
    return eventTypes.find((eventType) => eventType.id === requestedId) ?? eventTypes[0] ?? null;
}
exports.calendarService = {
    async connect(userId, input) {
        if (!input.api_key)
            throw new http_1.HttpError(400, "Cal.com API key is required");
        const client = new calcomClient_1.CalComClient(input.api_key);
        const [me, eventTypeResponse] = await Promise.all([client.getMe(), client.getEventTypes()]);
        const eventTypes = eventTypeResponse.data ?? eventTypeResponse.event_types ?? [];
        const selected = pickEventType(eventTypes, input.event_type_id);
        const connection = await calendarRepository_1.calendarRepository.upsert(userId, {
            apiKey: input.api_key,
            username: me.data?.username ?? me.data?.email ?? userId,
            eventTypeId: selected?.id ?? input.event_type_id ?? null,
            eventTypeSlug: selected?.slug ?? null,
            eventTypeName: selected?.title ?? null,
            calToolsEnabled: true,
        });
        return serialize(connection, userId);
    },
    async status(userId) {
        return serialize(await calendarRepository_1.calendarRepository.find(userId), userId);
    },
    async toggleTools(userId, enabled) {
        const existing = await calendarRepository_1.calendarRepository.find(userId);
        if (!existing)
            throw new http_1.HttpError(404, "Calendar is not connected");
        return serialize(await calendarRepository_1.calendarRepository.update(userId, { calToolsEnabled: enabled }), userId);
    },
    async eventTypes(userId) {
        const existing = await calendarRepository_1.calendarRepository.find(userId);
        if (!existing)
            throw new http_1.HttpError(404, "Calendar is not connected");
        const client = new calcomClient_1.CalComClient(existing.apiKey);
        const response = await client.getEventTypes();
        return { event_types: response.data ?? response.event_types ?? [] };
    },
    async availability(userId, days, timezone) {
        const existing = await calendarRepository_1.calendarRepository.find(userId);
        if (!existing?.eventTypeId)
            throw new http_1.HttpError(404, "Calendar event type is not configured");
        const client = new calcomClient_1.CalComClient(existing.apiKey);
        return client.getAvailability(existing.eventTypeId, days, timezone);
    },
    async book(userId, input) {
        const existing = await calendarRepository_1.calendarRepository.find(userId);
        if (!existing)
            throw new http_1.HttpError(404, "Calendar is not connected");
        const client = new calcomClient_1.CalComClient(existing.apiKey);
        return client.bookMeeting(input);
    },
    async updateEventType(userId, input) {
        const existing = await calendarRepository_1.calendarRepository.find(userId);
        if (!existing)
            throw new http_1.HttpError(404, "Calendar is not connected");
        return serialize(await calendarRepository_1.calendarRepository.update(userId, {
            eventTypeId: input.event_type_id ?? existing.eventTypeId,
            eventTypeSlug: input.event_type_slug ?? existing.eventTypeSlug,
            eventTypeName: input.event_type_name ?? existing.eventTypeName,
        }), userId);
    },
    async disconnect(userId) {
        await calendarRepository_1.calendarRepository.delete(userId);
        return disconnected(userId);
    },
};
