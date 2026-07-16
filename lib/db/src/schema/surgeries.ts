import { pgTable, serial, integer, text, date, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const surgeriesTable = pgTable("surgeries", {
  id: serial("id").primaryKey(),
  patientId: integer("patient_id").notNull(),
  surgeonId: integer("surgeon_id").notNull(),
  departmentId: integer("department_id").notNull(),
  scheduledDate: date("scheduled_date", { mode: "string" }).notNull(),
  operatingRoom: text("operating_room"),
  diagnosis: text("diagnosis"),
  procedure: text("procedure"),
  status: text("status").notNull().default("scheduled"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertSurgerySchema = createInsertSchema(surgeriesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertSurgery = z.infer<typeof insertSurgerySchema>;
export type Surgery = typeof surgeriesTable.$inferSelect;
