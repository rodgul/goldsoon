import { pgTable, serial, text, integer, date, timestamp, index } from "drizzle-orm/pg-core";

export const appointmentsTable = pgTable("appointments", {
  id: serial("id").primaryKey(),
  patientId: integer("patient_id").notNull(),
  doctorId: integer("doctor_id").notNull(),
  requestedDate: date("requested_date", { mode: "string" }).notNull(),
  reason: text("reason"),
  status: text("status").notNull().default("pending"), // pending | confirmed | cancelled | completed
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (t) => [
  index("appointments_patient_id_idx").on(t.patientId),
  index("appointments_doctor_id_idx").on(t.doctorId),
]);

export type Appointment = typeof appointmentsTable.$inferSelect;
