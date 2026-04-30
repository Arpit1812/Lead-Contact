import { CalComClient, type CalComEventType } from "../integrations/calcomClient";
import { calendarRepository } from "../repositories/calendarRepository";
import { HttpError } from "../utils/http";

function disconnected(userId: string) {
  return {
    connected: false,
    username: userId,
    event_type_id: null,
    event_type_slug: null,
    event_type_name: null,
    cal_tools_enabled: false,
  };
}

function serialize(connection: Awaited<ReturnType<typeof calendarRepository.find>>, userId: string) {
  if (!connection) return disconnected(userId);
  return {
    connected: true,
    username: connection.username ?? userId,
    event_type_id: connection.eventTypeId,
    event_type_slug: connection.eventTypeSlug,
    event_type_name: connection.eventTypeName,
    cal_tools_enabled: connection.calToolsEnabled,
  };
}

function pickEventType(eventTypes: CalComEventType[], requestedId?: number | null): CalComEventType | null {
  return eventTypes.find((eventType) => eventType.id === requestedId) ?? eventTypes[0] ?? null;
}

export const calendarService = {
  async connect(userId: string, input: { api_key?: string; event_type_id?: number | null }) {
    if (!input.api_key) throw new HttpError(400, "Cal.com API key is required");
    const client = new CalComClient(input.api_key);
    const [me, eventTypeResponse] = await Promise.all([client.getMe(), client.getEventTypes()]);
    const eventTypes = eventTypeResponse.data ?? eventTypeResponse.event_types ?? [];
    const selected = pickEventType(eventTypes, input.event_type_id);
    const connection = await calendarRepository.upsert(userId, {
      apiKey: input.api_key,
      username: me.data?.username ?? me.data?.email ?? userId,
      eventTypeId: selected?.id ?? input.event_type_id ?? null,
      eventTypeSlug: selected?.slug ?? null,
      eventTypeName: selected?.title ?? null,
      calToolsEnabled: true,
    });
    return serialize(connection, userId);
  },

  async status(userId: string) {
    return serialize(await calendarRepository.find(userId), userId);
  },

  async toggleTools(userId: string, enabled: boolean) {
    const existing = await calendarRepository.find(userId);
    if (!existing) throw new HttpError(404, "Calendar is not connected");
    return serialize(await calendarRepository.update(userId, { calToolsEnabled: enabled }), userId);
  },

  async eventTypes(userId: string) {
    const existing = await calendarRepository.find(userId);
    if (!existing) throw new HttpError(404, "Calendar is not connected");
    const client = new CalComClient(existing.apiKey);
    const response = await client.getEventTypes();
    return { event_types: response.data ?? response.event_types ?? [] };
  },

  async availability(userId: string, days: number, timezone: string) {
    const existing = await calendarRepository.find(userId);
    if (!existing?.eventTypeId) throw new HttpError(404, "Calendar event type is not configured");
    const client = new CalComClient(existing.apiKey);
    return client.getAvailability(existing.eventTypeId, days, timezone);
  },

  async book(userId: string, input: Record<string, unknown>) {
    const existing = await calendarRepository.find(userId);
    if (!existing) throw new HttpError(404, "Calendar is not connected");
    const client = new CalComClient(existing.apiKey);
    return client.bookMeeting(input);
  },

  async updateEventType(userId: string, input: { event_type_id?: number; event_type_slug?: string; event_type_name?: string }) {
    const existing = await calendarRepository.find(userId);
    if (!existing) throw new HttpError(404, "Calendar is not connected");
    return serialize(
      await calendarRepository.update(userId, {
        eventTypeId: input.event_type_id ?? existing.eventTypeId,
        eventTypeSlug: input.event_type_slug ?? existing.eventTypeSlug,
        eventTypeName: input.event_type_name ?? existing.eventTypeName,
      }),
      userId,
    );
  },

  async disconnect(userId: string) {
    await calendarRepository.delete(userId);
    return disconnected(userId);
  },
};
