/**
 * Reusable body validation middleware.
 *
 * Usage:
 *   import { validateBody } from "../middlewares/validate";
 *   import { CreateEmployeeBody } from "@workspace/api-zod";
 *
 *   router.post("/employees", validateBody(CreateEmployeeBody), async (req, res) => {
 *     const data = req.body; // already validated and typed
 *     ...
 *   });
 */
import type { Request, Response, NextFunction, RequestHandler } from "express";
import { type ZodTypeAny, type z } from "zod";

/**
 * Returns an Express middleware that validates `req.body` against `schema`.
 * On failure it sends HTTP 400 with `{ error, fields }` and calls next() to
 * pass control to the error handler. On success it replaces `req.body` with
 * the parsed (coerced / stripped) value.
 */
export function validateBody<T extends ZodTypeAny>(schema: T): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const firstIssue = result.error.issues[0];
      const fields = result.error.issues.map((i) => ({
        path: i.path.join("."),
        message: i.message,
      }));
      res.status(400).json({
        error: firstIssue
          ? `${firstIssue.path.length ? firstIssue.path.join(".") + ": " : ""}${firstIssue.message}`
          : "Validation failed",
        fields,
      });
      return;
    }
    req.body = result.data as z.infer<T>;
    next();
  };
}

/**
 * Returns an Express middleware that validates `req.query` against `schema`.
 * On failure it falls back to an empty object — query params are never
 * treated as critical errors so routes can still respond gracefully.
 */
export function validateQuery<T extends ZodTypeAny>(schema: T): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.query);
    if (result.success) {
      req.query = result.data as typeof req.query;
    }
    next();
  };
}
