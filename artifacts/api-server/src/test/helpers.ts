/**
 * Shared test database helpers.
 *
 * Tests create real records in the development DB and clean up after
 * themselves using unique clerkUserId values (uuid4-like strings).
 */
import { db, employeesTable, patientsTable, appointmentsTable, messagesTable } from "@workspace/db";
import { eq } from "drizzle-orm";

/** Generate a unique test ID prefix to namespace test records */
export function testId(prefix: string): string {
  return `test_${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export const TEST_FUTURE_DATE = "2030-01-01";
export const TEST_PAST_DATE = "1990-06-15";

/** Create a minimal doctor employee row in the DB (pending approval) */
export async function createTestDoctor(clerkUserId: string) {
  const [doc] = await db
    .insert(employeesTable)
    .values({
      clerkUserId,
      firstName: "Test",
      lastName: "Doctor",
      gender: "Male",
      designation: "Doctor",
      joiningDate: TEST_PAST_DATE,
      specialization: "General Medicine",
      qualification: "MBBS",
      licenseNumber: `TEST-${clerkUserId.slice(-6)}`,
      licenseAuthority: "Test Board",
      licenseExpiry: TEST_FUTURE_DATE,
      isDoctor: true,
      approvalStatus: "pending",
      phone: "555-0100",
      email: `testdoc+${clerkUserId}@example.com`,
    })
    .returning();
  return doc!;
}

/** Create a minimal patient row in the DB */
export async function createTestPatient(clerkUserId: string, assignedDoctorId?: number) {
  const [pat] = await db
    .insert(patientsTable)
    .values({
      clerkUserId,
      firstName: "Test",
      lastName: "Patient",
      gender: "Female",
      dateOfBirth: TEST_PAST_DATE,
      phone: "555-0200",
      email: `testpat+${clerkUserId}@example.com`,
      patientType: "Outpatient",
      status: "Admitted",
      admissionDate: new Date().toISOString().split("T")[0],
      assignedDoctorId: assignedDoctorId ?? null,
    })
    .returning();
  return pat!;
}

/** Approve a doctor in the DB directly (bypassing the API) */
export async function approveDoctor(clerkUserId: string) {
  const [doc] = await db
    .update(employeesTable)
    .set({ approvalStatus: "approved" })
    .where(eq(employeesTable.clerkUserId, clerkUserId))
    .returning();
  return doc!;
}

/** Delete all test employees created with the given clerkUserId */
export async function cleanupDoctor(clerkUserId: string) {
  await db.delete(employeesTable).where(eq(employeesTable.clerkUserId, clerkUserId));
}

/** Delete all test patients created with the given clerkUserId */
export async function cleanupPatient(clerkUserId: string) {
  await db.delete(patientsTable).where(eq(patientsTable.clerkUserId, clerkUserId));
}

/** Delete all appointments for a patient */
export async function cleanupPatientAppointments(patientId: number) {
  await db.delete(appointmentsTable).where(eq(appointmentsTable.patientId, patientId));
}
