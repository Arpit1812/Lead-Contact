export type CalComEventType = {
  id: number;
  title: string;
  slug?: string;
  length?: number;
};

export class CalComClient {
  constructor(private readonly apiKey: string) {}

  private async request<T>(path: string, options: RequestInit = {}, apiVersion = "2024-06-14"): Promise<T> {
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

    return (await response.json()) as T;
  }

  async getMe(): Promise<{ data?: { username?: string; email?: string } }> {
    return this.request("/me");
  }

  async getEventTypes(): Promise<{ data?: CalComEventType[]; event_types?: CalComEventType[] }> {
    return this.request("/event-types");
  }

  async getAvailability(eventTypeId: number, days = 7, timezone = "UTC"): Promise<unknown> {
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

  async bookMeeting(input: Record<string, unknown>): Promise<unknown> {
    return this.request("/bookings", { method: "POST", body: JSON.stringify(input) }, "2024-08-13");
  }
}
