"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CalComClient = void 0;
class CalComClient {
    apiKey;
    constructor(apiKey) {
        this.apiKey = apiKey;
    }
    async request(path, options = {}, apiVersion = "2024-06-14") {
        const response = await fetch(`https://api.cal.com/v2${path}`, {
            ...options,
            headers: {
                Authorization: `Bearer ${this.apiKey}`,
                "cal-api-version": apiVersion,
                "Content-Type": "application/json",
                ...(options.headers ?? {}),
            },
        });
        if (!response.ok) {
            throw new Error(`Cal.com request failed: ${response.status} ${await response.text()}`);
        }
        return (await response.json());
    }
    async getMe() {
        return this.request("/me");
    }
    async getEventTypes() {
        return this.request("/event-types");
    }
    async getAvailability(eventTypeId, days = 7, timezone = "UTC") {
        const start = new Date();
        const end = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
        const params = new URLSearchParams({
            eventTypeId: String(eventTypeId),
            start: start.toISOString(),
            end: end.toISOString(),
            timeZone: timezone,
        });
        return this.request(`/slots?${params.toString()}`, {}, "2024-09-04");
    }
    async bookMeeting(input) {
        return this.request("/bookings", { method: "POST", body: JSON.stringify(input) }, "2024-08-13");
    }
}
exports.CalComClient = CalComClient;
