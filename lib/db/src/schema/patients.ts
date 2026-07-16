import { pgTable, serial, text, integer, date, timestamp, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const patientsTable = pgTable("patients", {
  id: serial("id").primaryKey(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  gender: text("gender"),
  age: integer("age"),
  dateOfBirth: date("date_of_birth", { mode: "string" }),
  address: text("address"),
  phone: text("phone"),
  email: text("email"),
  emergencyContact: text("emergency_contact"),
  emergencyContactName: text("emergency_contact_name"),
  emergencyContactRelationship: text("emergency_contact_relationship"),
  emergencyContactPhone: text("emergency_contact_phone"),
  patientType: text("patient_type").notNull().default("outpatient"),
  bloodGroup: text("blood_group"),
  disease: text("disease"),
  allergies: text("allergies"),
  medicalHistory: text("medical_history"),
  currentMedications: text("current_medications"),
  previousSurgeries: text("previous_surgeries"),
  insuranceProvider: text("insurance_provider"),
  insuranceNumber: text("insurance_number"),
  policyHolderName: text("policy_holder_name"),
  admissionDate: date("admission_date", { mode: "string" }).notNull(),
  dischargeDate: date("discharge_date", { mode: "string" }),
  status: text("status").notNull().default("active"),
  assignedDoctorId: integer("assigned_doctor_id"),
  notes: text("notes"),
  clerkUserId: text("clerk_user_id").unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (t) => [
  index("patients_assigned_doctor_id_idx").on(t.assignedDoctorId),
]);

export const insertPatientSchema = createInsertSchema(patientsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertPatient = z.infer<typeof insertPatientSchema>;
export type Patient = typeof patientsTable.$inferSelect;
