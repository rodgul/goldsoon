import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import { clerkMiddleware } from "@clerk/express";
import { publishableKeyFromHost } from "@clerk/shared/keys";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import {
  CLERK_PROXY_PATH,
  clerkProxyMiddleware,
  getClerkProxyHost,
} from "./middlewares/clerkProxyMiddleware";
import router from "./routes";
import { logger } from "./lib/logger";

const app: Express = express();

// ─── Security headers ────────────────────────────────────────────────────────
// Helmet sets a sensible set of HTTP security headers. Cross-origin-Embedder
// headers are relaxed so the Clerk SDK can load from its CDN.
app.use(
  helmet({
    crossOriginEmbedderPolicy: false,
    crossOriginOpenerPolicy: false,
    contentSecurityPolicy: false, // Clerk's dynamic scripts need CSP flexibility
  }),
);

// ─── Request size limits ─────────────────────────────────────────────────────
// 500 KB is generous for a medical record; prevents multi-MB DoS payloads.
const jsonBodyLimit = "500kb";

// ─── Rate limiting ───────────────────────────────────────────────────────────
// Mutation limiter — covers signup, appointments, message sending, etc.
const mutationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 60,                   // 60 mutations per window per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests. Please try again later." },
  skip: (req) => process.env.NODE_ENV === "test",
});

// Strict limiter for registration routes (doctor/patient sign-up)
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 20,                   // 20 registrations per hour per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many registration attempts. Try again in an hour." },
  skip: () => process.env.NODE_ENV === "test",
});

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);

app.use(CLERK_PROXY_PATH, clerkProxyMiddleware());

app.use(cors({ credentials: true, origin: true }));
app.use(express.json({ limit: jsonBodyLimit }));
app.use(express.urlencoded({ extended: true, limit: jsonBodyLimit }));

app.use(
  clerkMiddleware((req) => ({
    publishableKey: publishableKeyFromHost(
      getClerkProxyHost(req) ?? "",
      process.env.CLERK_PUBLISHABLE_KEY,
    ),
  })),
);

// Apply rate limits to specific path prefixes
app.use("/api/doctor/register", registerLimiter);
app.use("/api/patient/register", registerLimiter);
app.use("/api/doctor", mutationLimiter);
app.use("/api/patient", mutationLimiter);

app.use("/api", router);

// Global error handler — must be the last middleware registered.
// Four-argument signature is required by Express to identify it as an error handler.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: unknown, _req: import("express").Request, res: import("express").Response, _next: import("express").NextFunction) => {
  const isProd = process.env.NODE_ENV === "production";
  if (err instanceof Error) {
    logger.error({ err }, err.message);
    res.status(500).json({ error: isProd ? "Internal server error" : err.message });
  } else {
    logger.error({ err }, "Unknown error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default app;
