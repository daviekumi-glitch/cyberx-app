import type { ZodTypeAny, z } from "zod";
import { apiErrorSchema } from "@cyberx/api-contracts";

export class ApiClientError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details?: unknown;

  constructor(code: string, message: string, status: number, details?: unknown) {
    super(message);
    this.name = "ApiClientError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export interface CallOptions<T extends ZodTypeAny> {
  path: string;
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  accessToken: string;
  schema: T;
  signal?: AbortSignal;
}

/**
 * Calls a Supabase Edge Function and validates the response against the shared
 * contract. Errors always surface as ApiClientError with a stable code.
 */
export async function callApi<T extends ZodTypeAny>(options: CallOptions<T>): Promise<z.infer<T>> {
  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!baseUrl || !anonKey) {
    throw new ApiClientError("not_configured", "Supabase is not configured", 503);
  }

  let response: Response;
  try {
    response = await fetch(`${baseUrl.replace(/\/$/, "")}/functions/v1/${options.path}`, {
      method: options.method ?? "GET",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${options.accessToken}`,
        apikey: anonKey,
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: options.signal,
    });
  } catch (error) {
    throw new ApiClientError(
      "network_error",
      error instanceof Error ? error.message : "Network request failed",
      0,
    );
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const parsed = apiErrorSchema.safeParse(payload);
    if (parsed.success) {
      throw new ApiClientError(parsed.data.error.code, parsed.data.error.message, response.status, parsed.data.error.details);
    }
    throw new ApiClientError("internal_error", "The request failed", response.status);
  }

  const result = options.schema.safeParse(payload);
  if (!result.success) {
    throw new ApiClientError("invalid_response", "The server returned an unexpected response", 502);
  }

  return result.data;
}
