import request from "supertest";

const dbMock = {
  prisma: {
    provider: { findMany: jest.fn().mockResolvedValue([]) },
    template: {
      findMany: jest.fn().mockResolvedValue([]),
      count: jest.fn().mockResolvedValue(0),
      create: jest.fn().mockResolvedValue({ id: "tpl_1", name: "n", subject: "s", body: "b" }),
      findFirst: jest.fn().mockResolvedValue({ id: "tpl_1", userId: "u1" }),
      update: jest.fn().mockResolvedValue({ id: "tpl_1", name: "new", subject: "s", body: "b" }),
      delete: jest.fn().mockResolvedValue({}),
    },
    contact: {
      createMany: jest.fn().mockResolvedValue({ count: 1 }),
      groupBy: jest.fn().mockResolvedValue([]),
      findMany: jest.fn().mockResolvedValue([]),
      count: jest.fn().mockResolvedValue(0),
      deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
    },
    prompt: {
      findMany: jest.fn().mockResolvedValue([]),
      findFirst: jest.fn().mockResolvedValue(null),
      updateMany: jest.fn().mockResolvedValue({ count: 0 }),
      create: jest.fn().mockResolvedValue({ id: "p1", name: "prompt", content: "hello" }),
      update: jest.fn().mockResolvedValue({ id: "p1", isDefault: true }),
      delete: jest.fn().mockResolvedValue({}),
    },
    campaign: {
      findMany: jest.fn().mockResolvedValue([]),
      create: jest.fn().mockResolvedValue({ id: "c1", name: "camp" }),
      findFirst: jest.fn().mockResolvedValue({ id: "c1", name: "camp" }),
    },
    emailLog: { findMany: jest.fn().mockResolvedValue([]) },
    user: { upsert: jest.fn().mockResolvedValue({ id: "u1" }) },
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

describe("Node backend API", () => {
  it("returns health", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("healthy");
  });

  it("guards user routes", async () => {
    const res = await request(app).get("/api/templates");
    expect(res.status).toBe(401);
  });

  it("lists templates for user", async () => {
    const res = await request(app).get("/api/templates").set("X-User-Id", "u1");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.templates)).toBe(true);
  });

  it("creates prompt", async () => {
    const res = await request(app)
      .post("/api/prompts")
      .set("X-User-Id", "u1")
      .send({ name: "Default", content: "Hello", is_default: true });
    expect(res.status).toBe(201);
    expect(res.body.id).toBe("p1");
  });

  it("accepts csv upload", async () => {
    const res = await request(app)
      .post("/api/contacts/upload")
      .set("X-User-Id", "u1")
      .attach("file", Buffer.from("name,email\nNamit,namit@example.com\n"), "contacts.csv");
    expect(res.status).toBe(201);
    expect(res.body.uploaded).toBe(1);
  });
});
