import request from "supertest";

const dbMock = {
  prisma: {
    provider: {
      findMany: jest.fn().mockResolvedValue([]),
      findFirst: jest.fn().mockResolvedValue({ id: "prov_1", accessToken: "token_1" }),
      create: jest.fn().mockResolvedValue({ id: "prov_1" }),
    },
    template: {
      findMany: jest.fn().mockResolvedValue([]),
      count: jest.fn().mockResolvedValue(0),
      create: jest.fn().mockResolvedValue({ id: "tpl_1", name: "n", subject: "s", body: "b" }),
      findFirst: jest.fn().mockResolvedValue({ id: "tpl_1", userId: "u1", body: "hello", subject: "subj" }),
      update: jest.fn().mockResolvedValue({ id: "tpl_1" }),
      delete: jest.fn().mockResolvedValue({}),
    },
    contact: {
      createMany: jest.fn().mockResolvedValue({ count: 1 }),
      groupBy: jest.fn().mockResolvedValue([]),
      findMany: jest.fn().mockResolvedValue([{ id: "ct_1", email: "a@a.com", name: "A", company: null, title: null }]),
      findFirst: jest.fn().mockResolvedValue({ id: "ct_1", userId: "u1" }),
      count: jest.fn().mockResolvedValue(1),
      deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
      delete: jest.fn().mockResolvedValue({}),
    },
    prompt: {
      findMany: jest.fn().mockResolvedValue([]),
      count: jest.fn().mockResolvedValue(0),
      findFirst: jest.fn().mockResolvedValue({ id: "p1", userId: "u1" }),
      updateMany: jest.fn().mockResolvedValue({ count: 0 }),
      create: jest.fn().mockResolvedValue({ id: "p1", name: "prompt", content: "hello" }),
      update: jest.fn().mockResolvedValue({ id: "p1", isDefault: true }),
      delete: jest.fn().mockResolvedValue({}),
    },
    campaign: {
      findMany: jest.fn().mockResolvedValue([]),
      count: jest.fn().mockResolvedValue(0),
      create: jest.fn().mockResolvedValue({ id: "c1", name: "camp", totalEmails: 0, sentEmails: 0 }),
      update: jest.fn().mockResolvedValue({ id: "c1", status: "completed", sentEmails: 1 }),
      findFirst: jest.fn().mockResolvedValue({ id: "c1", name: "camp", totalEmails: 10, sentEmails: 7 }),
    },
    emailLog: {
      create: jest.fn().mockResolvedValue({ id: "log_1" }),
      findMany: jest.fn().mockResolvedValue([]),
      count: jest.fn().mockResolvedValue(0),
    },
    user: {
      upsert: jest.fn().mockResolvedValue({ id: "u1" }),
      findMany: jest.fn().mockResolvedValue([]),
    },
    calendarConnection: {
      findUnique: jest.fn().mockResolvedValue({
        userId: "u1",
        apiKey: "cal_key",
        username: "u1",
        eventTypeId: 1,
        eventTypeSlug: "30min",
        eventTypeName: "30 Min Meeting",
        calToolsEnabled: true,
      }),
      upsert: jest.fn().mockResolvedValue({
        userId: "u1",
        apiKey: "cal_key",
        username: "u1",
        eventTypeId: 1,
        eventTypeSlug: "30min",
        eventTypeName: "30 Min Meeting",
        calToolsEnabled: true,
      }),
      update: jest.fn().mockResolvedValue({
        userId: "u1",
        apiKey: "cal_key",
        username: "u1",
        eventTypeId: 1,
        eventTypeSlug: "30min",
        eventTypeName: "30 Min Meeting",
        calToolsEnabled: true,
      }),
      deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
    conversation: {
      findMany: jest.fn().mockResolvedValue([]),
      count: jest.fn().mockResolvedValue(0),
      findFirst: jest.fn().mockResolvedValue({ id: "conv1", messages: [] }),
      findUnique: jest.fn().mockResolvedValue({ id: "conv1" }),
      upsert: jest.fn().mockResolvedValue({ id: "conv1" }),
      update: jest.fn().mockResolvedValue({ id: "conv1" }),
    },
    conversationMessage: {
      create: jest.fn().mockResolvedValue({ id: "msg1" }),
      findFirst: jest.fn().mockResolvedValue(null),
      findMany: jest.fn().mockResolvedValue([]),
    },
  },
  ensureUser: jest.fn().mockResolvedValue(undefined),
};

jest.mock("../src/db", () => dbMock);
jest.mock("../src/auth", () => ({
  auth: {
    api: {
      getSession: jest.fn().mockResolvedValue(null),
    },
  },
}));

import { app } from "../src/app";

const asUser = (req: request.Test) => req.set("X-User-Id", "u1");

describe("Route smoke tests", () => {
  beforeEach(() => {
    global.fetch = jest.fn(async (input: string | URL | Request) => {
      const url = String(input);
      if (url.includes("oauth2.googleapis.com/token")) {
        return new Response(JSON.stringify({ access_token: "token_1", refresh_token: "refresh_1" }), { status: 200 });
      }
      if (url.includes("googleapis.com/oauth2/v2/userinfo")) {
        return new Response(JSON.stringify({ email: "test@example.com", name: "Test User" }), { status: 200 });
      }
      if (url.includes("gmail.googleapis.com/gmail/v1/users/me/messages/send")) {
        return new Response(JSON.stringify({ id: "gmail_msg_1" }), { status: 200 });
      }
      if (url.includes("generativelanguage.googleapis.com")) {
        return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "AI ok" }] } }] }), { status: 200 });
      }
      if (url.includes("api.cal.com/v2/me")) {
        return new Response(JSON.stringify({ data: { username: "u1" } }), { status: 200 });
      }
      if (url.includes("api.cal.com/v2/event-types")) {
        return new Response(JSON.stringify({ data: [{ id: 1, title: "30 Min Meeting", slug: "30min", length: 30 }] }), { status: 200 });
      }
      if (url.includes("api.cal.com/v2/slots")) {
        return new Response(JSON.stringify({ available_slots: [] }), { status: 200 });
      }
      if (url.includes("api.cal.com/v2/bookings")) {
        return new Response(JSON.stringify({ booked: true }), { status: 200 });
      }
      return new Response("not mocked", { status: 404 });
    }) as unknown as typeof fetch;
  });

  it("covers auth and providers", async () => {
    expect((await asUser(request(app).get("/api/providers/google/url?state=s1"))).status).toBe(200);
    expect((await request(app).get("/api/oauth/callback/gmail?code=abc")).status).toBe(401);
    expect((await asUser(request(app).get("/api/providers"))).status).toBe(200);
  });

  it("covers contacts routes", async () => {
    expect(
      (await asUser(request(app).post("/api/contacts/upload").attach("file", Buffer.from("name,email\nA,a@a.com\n"), "c.csv"))).status,
    ).toBe(201);
    expect((await asUser(request(app).get("/api/contacts"))).status).toBe(200);
    expect((await asUser(request(app).delete("/api/contacts/ct_1"))).status).toBe(200);
    expect((await asUser(request(app).delete("/api/contacts/by-source/src"))).status).toBe(200);
    expect((await asUser(request(app).get("/api/contacts/stats"))).status).toBe(200);
    expect((await asUser(request(app).get("/api/contacts/uploads"))).status).toBe(200);
    expect((await asUser(request(app).get("/api/contacts/by-source/src"))).status).toBe(200);
  });

  it("covers templates routes", async () => {
    expect((await asUser(request(app).post("/api/templates").send({ name: "n", subject: "s", body: "b" }))).status).toBe(201);
    expect((await asUser(request(app).get("/api/templates"))).status).toBe(200);
    expect((await asUser(request(app).get("/api/templates/tpl_1"))).status).toBe(200);
    expect((await asUser(request(app).put("/api/templates/tpl_1").send({ name: "n", subject: "s", body: "b" }))).status).toBe(200);
    expect((await asUser(request(app).delete("/api/templates/tpl_1"))).status).toBe(200);
    expect((await asUser(request(app).post("/api/templates/tpl_1/preview").send({ variables: {} }))).status).toBe(200);
  });

  it("covers prompts routes", async () => {
    expect((await asUser(request(app).get("/api/prompts/system-default"))).status).toBe(200);
    expect((await asUser(request(app).post("/api/prompts").send({ name: "n", content: "c" }))).status).toBe(201);
    expect((await asUser(request(app).get("/api/prompts"))).status).toBe(200);
    expect((await asUser(request(app).get("/api/prompts/p1"))).status).toBe(200);
    expect((await asUser(request(app).put("/api/prompts/p1").send({ name: "x" }))).status).toBe(200);
    expect((await asUser(request(app).post("/api/prompts/p1/set-default"))).status).toBe(200);
    expect((await asUser(request(app).delete("/api/prompts/p1"))).status).toBe(200);
    expect((await asUser(request(app).post("/api/prompts/test").send({}))).status).toBe(200);
  });

  it("covers campaigns routes", async () => {
    expect(
      (await asUser(request(app).post("/api/campaigns/send").send({ csv_source: "src", template_id: "tpl_1" }))).status,
    ).toBe(200);
    expect((await asUser(request(app).get("/api/campaigns"))).status).toBe(200);
    expect((await asUser(request(app).post("/api/campaigns").send({ name: "camp" }))).status).toBe(201);
    expect((await asUser(request(app).get("/api/campaigns/logs"))).status).toBe(200);
    expect((await asUser(request(app).get("/api/campaigns/c1"))).status).toBe(200);
    expect(
      (await asUser(request(app).post("/api/campaigns/preview").send({ csv_source: "src", template_id: "tpl_1" })))
        .status,
    ).toBe(200);
    expect((await asUser(request(app).get("/api/campaigns/stats/c1"))).status).toBe(200);
    expect((await asUser(request(app).get("/api/campaigns/c1/emails"))).status).toBe(200);
    expect((await asUser(request(app).get("/api/campaigns/c1/auto-reply"))).status).toBe(200);
    expect((await asUser(request(app).put("/api/campaigns/c1/auto-reply").send({ enabled: true }))).status).toBe(200);
    expect((await asUser(request(app).get("/api/campaigns/c1/conversations"))).status).toBe(200);
    expect((await asUser(request(app).get("/api/campaigns/c1/conversations/conv1"))).status).toBe(200);
  });

  it("covers calendar, internal, and webhooks routes", async () => {
    expect((await asUser(request(app).post("/api/calendar/connect").send({ api_key: "cal_key" }))).status).toBe(200);
    expect((await asUser(request(app).get("/api/calendar/status"))).status).toBe(200);
    expect((await asUser(request(app).put("/api/calendar/toggle-tools").send({ enabled: true }))).status).toBe(200);
    expect((await asUser(request(app).get("/api/calendar/event-types"))).status).toBe(200);
    expect((await asUser(request(app).get("/api/calendar/availability"))).status).toBe(200);
    expect((await asUser(request(app).post("/api/calendar/book").send({}))).status).toBe(200);
    expect((await asUser(request(app).put("/api/calendar/event-type").send({}))).status).toBe(200);
    expect((await asUser(request(app).delete("/api/calendar/disconnect"))).status).toBe(200);

    expect((await asUser(request(app).post("/api/internal/email-logs").send({}))).status).toBe(200);
    expect((await asUser(request(app).get("/api/internal/auto-reply-campaigns"))).status).toBe(200);
    expect((await asUser(request(app).get("/api/internal/conversations/c1"))).status).toBe(200);
    expect((await asUser(request(app).get("/api/internal/message-exists/msg1"))).status).toBe(200);
    expect((await asUser(request(app).post("/api/internal/record-reply").send({}))).status).toBe(200);
    expect((await asUser(request(app).post("/api/internal/record-auto-reply").send({}))).status).toBe(200);
    expect((await asUser(request(app).get("/api/internal/users-with-auto-reply"))).status).toBe(200);
    expect((await asUser(request(app).get("/api/internal/conversation-history/conv1"))).status).toBe(200);
    expect((await asUser(request(app).get("/api/internal/calendar-availability/u1"))).status).toBe(200);
    expect((await asUser(request(app).post("/api/internal/book-meeting").send({}))).status).toBe(200);

    expect((await asUser(request(app).post("/api/webhooks/trigger/campaign-status").send({}))).status).toBe(200);
    expect((await asUser(request(app).post("/api/webhooks/trigger/campaign-progress").send({}))).status).toBe(200);
    expect((await asUser(request(app).post("/api/webhooks/trigger/trigger-run-id").send({}))).status).toBe(200);
  });
});
