import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../app";

// isRecentDate is a helper function for tests
// that returns true if given string can be parsed as date
// and is within two seconds from now
function isRecentDate(value: unknown): boolean {
  if (typeof value !== "string") return false;

  const parsedDate = new Date(value).getTime();

  if (isNaN(parsedDate)) return false;

  return Math.abs(Date.now() - parsedDate) < 2000;
}

describe("GET /api/documents", () => {
  it("returns a document", async () => {
    await request(app).post("/api/documents").send({ name: "Listed Doc" });

    const res = await request(app).get("/api/documents");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);

    const doc = res.body.find((d: { name: string }) => d.name === "Listed Doc");
    expect(doc).toBeDefined();
    expect(doc.id).toBeDefined();
    expect(doc.content).toBe("");
    expect(doc.version).toBe(0);
    expect(isRecentDate(doc.createdAt)).toBe(true);
    expect(isRecentDate(doc.updatedAt)).toBe(true);
  });
});

describe("POST /api/documents", () => {
  it("creates a document and returns it", async () => {
    const res = await request(app)
      .post("/api/documents")
      .send({ name: "Test Doc" });
    expect(res.status).toBe(200);
    expect(res.body.id).toBeDefined();
    expect(res.body.name).toBe("Test Doc");
    expect(res.body.content).toBe("");
    expect(res.body.version).toBe(0);
    expect(isRecentDate(res.body.createdAt)).toBe(true);
    expect(isRecentDate(res.body.updatedAt)).toBe(true);
    expect(res.body.createdAt).toBe(res.body.updatedAt);
  });

  it("returns 400 when name is missing", async () => {
    const res = await request(app).post("/api/documents").send({});
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  it("returns 400 when name is blank", async () => {
    const res = await request(app).post("/api/documents").send({ name: "   " });
    expect(res.status).toBe(400);
  });
});

describe("GET /api/documents/:id", () => {
  it("returns the document by id", async () => {
    const created = await request(app)
      .post("/api/documents")
      .send({ name: "Findable Doc" });

    const res = await request(app).get(`/api/documents/${created.body.id}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(created.body.id);
    expect(res.body.name).toBe("Findable Doc");
    expect(isRecentDate(res.body.createdAt)).toBe(true);
    expect(isRecentDate(res.body.updatedAt)).toBe(true);
    expect(res.body.createdAt).toBe(created.body.createdAt);
    expect(res.body.updatedAt).toBe(created.body.updatedAt);
  });

  it("returns 404 for unknown id", async () => {
    const res = await request(app).get("/api/documents/nonexistent-id");
    expect(res.status).toBe(404);
    expect(res.body.error).toBeDefined();
  });
});
