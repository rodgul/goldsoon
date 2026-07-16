/**
 * Doctor lifecycle integration tests.
 *
 * Flow: register → pending state → admin approves → doctor can access portal.
 *
 * Auth is mocked via setup.ts (see vi.mock(@clerk/express)).
 * We use the real dev database and clean up after each test.
 */
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import app from "../app";
import { setTestAuth } from "./setup";
import {
  testId,
  createTestDoctor,
  approveDoctor,
  cleanupDoctor,
  TEST_FUTURE_DATE,
} from "./helpers";

describe("Doctor lifecycle", () => {
  let doctorClerkId: string;
  let adminClerkId: string;

  beforeEach(() => {
    doctorClerkId = testId("doctor");
    adminClerkId = testId("admin");
  });

  afterEach(async () => {
    await cleanupDoctor(doctorClerkId);
  });

  // ─────────────────────────────────────────────────────────────────────────
  it("GET /api/doctor/me returns 404 before registration", async () => {
    setTestAuth(doctorClerkId, "doctor");
    const res = await request(app).get("/api/doctor/me");
    expect(res.status).toBe(404);
  });

  // ─────────────────────────────────────────────────────────────────────────
  it("POST /api/doctor/register rejects missing required fields", async () => {
    setTestAuth(doctorClerkId, "doctor");
    const res = await request(app)
      .post("/api/doctor/register")
      .send({ firstName: "Incomplete" }); // missing most required fields
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error");
  });

  // ─────────────────────────────────────────────────────────────────────────
  it("POST /api/doctor/register creates a pending doctor profile", async () => {
    setTestAuth(doctorClerkId, "doctor");
    const res = await request(app)
      .post("/api/doctor/register")
      .send({
        firstName: "Alice",
        lastName: "Smith",
        gender: "Female",
        dateOfBirth: "1985-03-20",
        phone: "555-0101",
        email: `alice+${doctorClerkId}@example.com`,
        specialization: "Cardiology",
        qualification: "MBBS, MD",
        licenseNumber: `LIC-${doctorClerkId.slice(-6)}`,
        licenseAuthority: "State Medical Board",
        licenseExpiry: TEST_FUTURE_DATE,
      });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      firstName: "Alice",
      lastName: "Smith",
      approvalStatus: "pending",
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  it("pending doctor cannot access doctor routes (403 from requireApproved)", async () => {
    await createTestDoctor(doctorClerkId); // status: pending

    setTestAuth(doctorClerkId, "doctor");
    const res = await request(app).get("/api/doctor/patients");
    expect(res.status).toBe(403);
  });

  // ─────────────────────────────────────────────────────────────────────────
  it("admin can see pending doctor in the approvals queue", async () => {
    await createTestDoctor(doctorClerkId);

    setTestAuth(adminClerkId, "admin");
    const res = await request(app).get("/api/admin/accounts/pending-doctors");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    // Our test doctor's clerkUserId should appear
    const found = res.body.some((a: any) => a.clerkUserId === doctorClerkId);
    expect(found).toBe(true);
  });

  // ─────────────────────────────────────────────────────────────────────────
  it("admin approves doctor → doctor can access portal", async () => {
    await createTestDoctor(doctorClerkId);

    // Admin approves
    setTestAuth(adminClerkId, "admin");
    const approveRes = await request(app)
      .post(`/api/admin/accounts/${doctorClerkId}/approve`);
    expect(approveRes.status).toBe(200);
    expect(approveRes.body).toMatchObject({ ok: true });

    // Now the doctor can read their profile
    setTestAuth(doctorClerkId, "doctor");
    const meRes = await request(app).get("/api/doctor/me");
    expect(meRes.status).toBe(200);
    expect(meRes.body).toMatchObject({
      approvalStatus: "approved",
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  it("non-admin cannot access admin routes (403)", async () => {
    setTestAuth(doctorClerkId, "doctor");
    const res = await request(app).get("/api/admin/accounts");
    expect(res.status).toBe(403);
  });

  // ─────────────────────────────────────────────────────────────────────────
  it("unauthenticated request returns 401", async () => {
    // Do not call setTestAuth → userId is null
    const res = await request(app).get("/api/admin/accounts");
    expect(res.status).toBe(401);
  });

  // ─────────────────────────────────────────────────────────────────────────
  it("license expiry date must be in the future", async () => {
    setTestAuth(doctorClerkId, "doctor");
    const res = await request(app)
      .post("/api/doctor/register")
      .send({
        firstName: "Bob",
        lastName: "Jones",
        gender: "Male",
        dateOfBirth: "1980-01-01",
        phone: "555-0102",
        specialization: "Surgery",
        qualification: "MBBS",
        licenseNumber: "EXP-LICENSE",
        licenseAuthority: "Board",
        licenseExpiry: "2000-01-01", // in the past → should fail
      });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/expiry|future/i);
  });
});
