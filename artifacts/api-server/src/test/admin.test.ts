/**
 * Admin workflow integration tests.
 *
 * Tests the admin-only operations: listing accounts, approving/rejecting doctors,
 * and verifying that non-admins are properly rejected.
 */
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import app from "../app";
import { setTestAuth } from "./setup";
import {
  testId,
  createTestDoctor,
  cleanupDoctor,
  cleanupPatient,
  createTestPatient,
} from "./helpers";

describe("Admin workflow", () => {
  let adminClerkId: string;
  let doctorClerkId: string;
  let patientClerkId: string;

  beforeEach(() => {
    adminClerkId = testId("admin");
    doctorClerkId = testId("doc_admin_test");
    patientClerkId = testId("pat_admin_test");
  });

  afterEach(async () => {
    await cleanupDoctor(doctorClerkId);
    await cleanupPatient(patientClerkId);
  });

  // ─────────────────────────────────────────────────────────────────────────
  it("unauthenticated request to admin route returns 401", async () => {
    // No setTestAuth call → userId is null
    const res = await request(app).get("/api/admin/accounts");
    expect(res.status).toBe(401);
  });

  // ─────────────────────────────────────────────────────────────────────────
  it("doctor role cannot access admin routes (403)", async () => {
    setTestAuth(doctorClerkId, "doctor");
    const res = await request(app).get("/api/admin/accounts");
    expect(res.status).toBe(403);
  });

  // ─────────────────────────────────────────────────────────────────────────
  it("patient role cannot access admin routes (403)", async () => {
    setTestAuth(patientClerkId, "patient");
    const res = await request(app).get("/api/admin/accounts");
    expect(res.status).toBe(403);
  });

  // ─────────────────────────────────────────────────────────────────────────
  it("admin can list accounts", async () => {
    setTestAuth(adminClerkId, "admin");
    const res = await request(app).get("/api/admin/accounts");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  // ─────────────────────────────────────────────────────────────────────────
  it("admin can list pending doctors", async () => {
    await createTestDoctor(doctorClerkId);

    setTestAuth(adminClerkId, "admin");
    const res = await request(app).get("/api/admin/accounts/pending-doctors");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    // Our pending doctor must appear
    const found = res.body.some((a: any) => a.clerkUserId === doctorClerkId);
    expect(found).toBe(true);
  });

  // ─────────────────────────────────────────────────────────────────────────
  it("admin approves a doctor → doctor no longer appears in pending queue", async () => {
    await createTestDoctor(doctorClerkId);

    setTestAuth(adminClerkId, "admin");
    const approveRes = await request(app).post(`/api/admin/accounts/${doctorClerkId}/approve`);
    expect(approveRes.status).toBe(200);

    const pendingRes = await request(app).get("/api/admin/accounts/pending-doctors");
    expect(pendingRes.status).toBe(200);
    const stillPending = pendingRes.body.some((a: any) => a.clerkUserId === doctorClerkId);
    expect(stillPending).toBe(false);
  });

  // ─────────────────────────────────────────────────────────────────────────
  it("admin rejects a doctor → doctor no longer appears in pending queue", async () => {
    await createTestDoctor(doctorClerkId);

    setTestAuth(adminClerkId, "admin");
    const rejectRes = await request(app).post(`/api/admin/accounts/${doctorClerkId}/reject`);
    expect(rejectRes.status).toBe(200);

    const pendingRes = await request(app).get("/api/admin/accounts/pending-doctors");
    const stillPending = pendingRes.body.some((a: any) => a.clerkUserId === doctorClerkId);
    expect(stillPending).toBe(false);
  });

  // ─────────────────────────────────────────────────────────────────────────
  it("admin can view dashboard stats", async () => {
    setTestAuth(adminClerkId, "admin");
    const res = await request(app).get("/api/dashboard/stats");
    expect(res.status).toBe(200);
    // Dashboard should return an object with stats
    expect(typeof res.body).toBe("object");
  });

  // ─────────────────────────────────────────────────────────────────────────
  it("admin can access employee list", async () => {
    setTestAuth(adminClerkId, "admin");
    const res = await request(app).get("/api/employees");
    expect(res.status).toBe(200);
    // Response is now paginated: { data: [], total: number }
    expect(res.body).toHaveProperty("data");
    expect(res.body).toHaveProperty("total");
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(typeof res.body.total).toBe("number");
  });

  // ─────────────────────────────────────────────────────────────────────────
  it("admin can access patients list", async () => {
    setTestAuth(adminClerkId, "admin");
    const res = await request(app).get("/api/patients");
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("data");
    expect(res.body).toHaveProperty("total");
  });
});
