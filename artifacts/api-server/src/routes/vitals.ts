import { Router, type IRouter } from "express";
import { db, vitalsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { ListVitalsParams, CreateVitalParams, CreateVitalBody } from "@workspace/api-zod";

const router: IRouter = Router();

function fmtVital(v: typeof vitalsTable.$inferSelect) {
  return {
    ...v,
    temperature: v.temperature ? parseFloat(v.temperature) : null,
    weight: v.weight ? parseFloat(v.weight) : null,
    height: v.height ? parseFloat(v.height) : null,
    bmi: v.bmi ? parseFloat(v.bmi) : null,
    oxygenSaturation: v.oxygenSaturation ? parseFloat(v.oxygenSaturation) : null,
    bloodSugar: v.bloodSugar ? parseFloat(v.bloodSugar) : null,
    recordedAt: v.recordedAt.toISOString(),
    createdAt: v.createdAt.toISOString(),
  };
}

router.get("/patients/:patientId/vitals", async (req, res): Promise<void> => {
  const params = ListVitalsParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const vitals = await db.select().from(vitalsTable)
    .where(eq(vitalsTable.patientId, params.data.patientId))
    .orderBy(sql`${vitalsTable.recordedAt} desc`);
  res.json(vitals.map(fmtVital));
});

router.post("/patients/:patientId/vitals", async (req, res): Promise<void> => {
  const params = CreateVitalParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = CreateVitalBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  // compute BMI if height+weight present
  let bmi: string | undefined;
  if (parsed.data.weight && parsed.data.height) {
    const h = parsed.data.height / 100;
    bmi = (parsed.data.weight / (h * h)).toFixed(2);
  }

  const [vital] = await db.insert(vitalsTable).values({
    ...parsed.data,
    patientId: params.data.patientId,
    temperature: parsed.data.temperature?.toString(),
    weight: parsed.data.weight?.toString(),
    height: parsed.data.height?.toString(),
    oxygenSaturation: parsed.data.oxygenSaturation?.toString(),
    bloodSugar: parsed.data.bloodSugar?.toString(),
    bmi,
    recordedAt: parsed.data.recordedAt ? new Date(parsed.data.recordedAt) : new Date(),
  }).returning();
  res.status(201).json(fmtVital(vital!));
});

export default router;
