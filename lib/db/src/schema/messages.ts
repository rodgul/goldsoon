import { pgTable, serial, text, integer, timestamp, index } from "drizzle-orm/pg-core";

export const messagesTable = pgTable("messages", {
  id: serial("id").primaryKey(),
  patientId: integer("patient_id").notNull(),
  doctorId: integer("doctor_id").notNull(),
  senderRole: text("sender_role").notNull(), // patient | doctor
  body: text("body").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  readAt: timestamp("read_at", { withTimezone: true }),
}, (t) => [
  index("messages_patient_id_idx").on(t.patientId),
  index("messages_doctor_id_idx").on(t.doctorId),
]);

export type Message = typeof messagesTable.$inferSelect;
