import { pgTable, serial, integer, numeric, text, timestamp, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const vitalsTable = pgTable("vitals", {
  id: serial("id").primaryKey(),
  patientId: integer("patient_id").notNull(),
  temperature: numeric("temperature", { precision: 5, scale: 2 }),
  pulse: integer("pulse"),
  systolicBp: integer("systolic_bp"),
  diastolicBp: integer("diastolic_bp"),
  respiration: integer("respiration"),
  weight: numeric("weight", { precision: 6, scale: 2 }),
  height: numeric("height", { precision: 5, scale: 2 }),
  bmi: numeric("bmi", { precision: 5, scale: 2 }),
  oxygenSaturation: numeric("oxygen_saturation", { precision: 5, scale: 2 }),
  bloodSugar: numeric("blood_sugar", { precision: 6, scale: 2 }),
  recordedBy: text("recorded_by"),
  recordedAt: timestamp("recorded_at", { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("vitals_patient_id_idx").on(t.patientId),
]);

export const insertVitalSchema = createInsertSchema(vitalsTable).omit({ id: true, createdAt: true, bmi: true });
export type InsertVital = z.infer<typeof insertVitalSchema>;
export type Vital = typeof vitalsTable.$inferSelect;
