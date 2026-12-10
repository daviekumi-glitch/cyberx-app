/** Canonical error type for every CyberX edge function. */
export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details?: unknown;

  constructor(code: string, message: string, status: number, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export const badRequest = (message: string, details?: unknown) =>
  new ApiError("bad_request", message, 400, details);

export const unauthorized = (message = "Authentication required") =>
  new ApiError("unauthorized", message, 401);

export const forbidden = (message = "You do not have permission to do that") =>
  new ApiError("forbidden", message, 403);

export const notFound = (message = "Not found") => new ApiError("not_found", message, 404);

export const conflict = (message: string) => new ApiError("conflict", message, 409);

export const unprocessable = (message: string, details?: unknown) =>
  new ApiError("validation_failed", message, 422, details);

export const tooManyRequests = (message = "Too many requests", details?: unknown) =>
  new ApiError("rate_limited", message, 429, details);

export const notConfigured = (message: string, details?: unknown) =>
  new ApiError("not_configured", message, 503, details);

export const internal = (message = "Something went wrong on our side") =>
  new ApiError("internal_error", message, 500);

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (error instanceof Error) {
    return new ApiError("internal_error", error.message, 500);
  }
  return internal();
}
