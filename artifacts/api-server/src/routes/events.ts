/**
 * Server-Sent Events (SSE) endpoint for real-time messaging.
 *
 * The browser opens an EventSource to this endpoint; the server pushes
 * newMessage events whenever a message is inserted in the relevant thread.
 *
 * Two sub-routes:
 *   GET /events/messages/doctor?patientId=<id>  — doctor watching a patient thread
 *   GET /events/messages/patient                — patient watching their own thread
 *
 * Auth is enforced by requireAuth in routes/index.ts; role checks happen here.
 */
import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import { db, employeesTable, patientsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { messageEmitter, messageChannel, type NewMessageEvent } from "../lib/messageEvents";

const router: IRouter = Router();

function sseSetup(res: import("express").Response) {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no"); // disable Nginx proxy buffering
  res.flushHeaders();
}

function sseSubscribe(
  req: import("express").Request,
  res: import("express").Response,
  channel: string,
) {
  const handler = (event: NewMessageEvent) => {
    res.write(`data: ${JSON.stringify(event)}\n\n`);
  };

  messageEmitter.on(channel, handler);

  // Keep-alive ping every 25 s to prevent proxy timeouts
  const ping = setInterval(() => {
    res.write(": ping\n\n");
  }, 25_000);

  req.on("close", () => {
    messageEmitter.off(channel, handler);
    clearInterval(ping);
    res.end();
  });
}

// Doctor subscribes to one patient's thread
router.get("/events/messages/doctor", async (req, res): Promise<void> => {
  const patientId = parseInt(req.query.patientId as string, 10);
  if (isNaN(patientId)) {
    res.status(400).json({ error: "patientId query param is required" });
    return;
  }

  const auth = getAuth(req);
  const [doc] = await db
    .select()
    .from(employeesTable)
    .where(and(eq(employeesTable.clerkUserId, auth.userId!), eq(employeesTable.isDoctor, true)));

  if (!doc) { res.status(404).json({ error: "Doctor profile not found" }); return; }

  sseSetup(res);
  sseSubscribe(req, res, messageChannel(patientId, doc.id));
});

// Patient subscribes to their assigned doctor's thread
router.get("/events/messages/patient", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  const [patient] = await db
    .select()
    .from(patientsTable)
    .where(eq(patientsTable.clerkUserId, auth.userId!));

  if (!patient) { res.status(404).json({ error: "Patient profile not found" }); return; }
  if (!patient.assignedDoctorId) {
    // No doctor assigned yet — send one empty comment so EventSource stays open,
    // then close cleanly (no channel to subscribe to).
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.flushHeaders();
    res.write(": no-doctor\n\n");
    res.end();
    return;
  }

  sseSetup(res);
  sseSubscribe(req, res, messageChannel(patient.id, patient.assignedDoctorId));
});

export default router;
