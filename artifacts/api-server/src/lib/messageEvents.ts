/**
 * In-process event bus for real-time messaging via Server-Sent Events.
 *
 * When a message is posted (doctor.ts or patient.ts), call emitNewMessage().
 * The SSE endpoint (routes/events.ts) subscribes and pushes the payload to the
 * browser over an open EventSource connection.
 *
 * This is intentionally simple: events are in-memory only, meaning they don't
 * survive server restarts and won't work across multiple server instances.
 * For production scale, replace the EventEmitter with a Redis pub/sub channel.
 */
import { EventEmitter } from "events";

export const messageEmitter = new EventEmitter();
messageEmitter.setMaxListeners(200); // allow many concurrent SSE connections

export interface NewMessageEvent {
  patientId: number;
  doctorId: number;
  message: {
    id: number;
    senderRole: string;
    body: string;
    createdAt: string;
  };
}

/** Call this after every successful message INSERT. */
export function emitNewMessage(event: NewMessageEvent): void {
  // Emit on the thread-pair channel so only the relevant conversation is notified.
  messageEmitter.emit(`messages:${event.patientId}:${event.doctorId}`, event);
}

/** Channel key used by the SSE route and emitter — must match. */
export function messageChannel(patientId: number, doctorId: number): string {
  return `messages:${patientId}:${doctorId}`;
}
