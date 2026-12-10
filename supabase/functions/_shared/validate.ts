import { z } from "npm:zod@3.25.76";
import { unprocessable } from "./errors.ts";

export async function parseJson<T extends z.ZodTypeAny>(req: Request, schema: T): Promise<z.infer<T>> {
  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    throw unprocessable("Request body must be valid JSON");
  }

  const result = schema.safeParse(payload);
  if (!result.success) {
    throw unprocessable("Request validation failed", result.error.issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message,
    })));
  }
  return result.data;
}

export const paginationSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).default(0),
});

export type Pagination = z.infer<typeof paginationSchema>;
