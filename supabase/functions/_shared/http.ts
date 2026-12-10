import { ApiError, toApiError } from "./errors.ts";

export const SECURITY_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
  "Cache-Control": "no-store",
};

export function corsHeaders(origin: string | null, allowedOrigins: string[]): Record<string, string> {
  const headers: Record<string, string> = { Vary: "Origin" };
  if (origin && allowedOrigins.includes(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Credentials"] = "true";
    headers["Access-Control-Allow-Headers"] = "authorization, x-client-info, apikey, content-type";
    headers["Access-Control-Allow-Methods"] = "GET, POST, PATCH, DELETE, OPTIONS";
    headers["Access-Control-Max-Age"] = "86400";
  }
  return headers;
}

export function preflight(req: Request, allowedOrigins: string[]): Response {
  return new Response(null, {
    status: 204,
    headers: { ...corsHeaders(req.headers.get("origin"), allowedOrigins), ...SECURITY_HEADERS },
  });
}

export function jsonResponse(
  body: unknown,
  options: { status?: number; origin?: string | null; allowedOrigins?: string[]; requestId?: string } = {},
): Response {
  const headers: Record<string, string> = {
    "Content-Type": "application/json; charset=utf-8",
    ...SECURITY_HEADERS,
    ...corsHeaders(options.origin ?? null, options.allowedOrigins ?? []),
  };
  if (options.requestId) headers["X-Request-Id"] = options.requestId;

  return new Response(JSON.stringify(body), { status: options.status ?? 200, headers });
}

export function errorResponse(
  error: unknown,
  options: { origin?: string | null; allowedOrigins?: string[]; requestId?: string } = {},
): Response {
  const apiError = toApiError(error);
  const payload = {
    error: {
      code: apiError.code,
      message: apiError.status >= 500 ? "Something went wrong on our side" : apiError.message,
      ...(apiError.details ? { details: apiError.details } : {}),
    },
    request_id: options.requestId ?? null,
  };

  if (apiError.status >= 500) {
    console.error(JSON.stringify({ level: "error", code: apiError.code, message: apiError.message, request_id: options.requestId }));
  }

  return jsonResponse(payload, { status: apiError.status, ...options });
}

export function requestId(req: Request): string {
  return req.headers.get("x-request-id") ?? crypto.randomUUID();
}

export function methodNotAllowed(allowed: string[], options: Parameters<typeof jsonResponse>[1] = {}): Response {
  return jsonResponse(
    { error: { code: "method_not_allowed", message: `Use ${allowed.join(", ")}` } },
    { status: 405, ...options },
  );
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}
