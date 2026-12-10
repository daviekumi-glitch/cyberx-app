import { assertEquals } from "jsr:@std/assert@1.0.8";
import { ApiError, forbidden, notConfigured, toApiError } from "../_shared/errors.ts";
import { corsHeaders, errorResponse, jsonResponse, methodNotAllowed } from "../_shared/http.ts";

Deno.test("cors only reflects allow-listed origins", () => {
  assertEquals(corsHeaders("https://cyberx.example", ["https://cyberx.example"])["Access-Control-Allow-Origin"],
    "https://cyberx.example");
  assertEquals(corsHeaders("https://evil.example", ["https://cyberx.example"])["Access-Control-Allow-Origin"],
    undefined);
});

Deno.test("responses carry hardened security headers", async () => {
  const response = jsonResponse({ ok: true }, { allowedOrigins: [] });
  assertEquals(response.headers.get("X-Content-Type-Options"), "nosniff");
  assertEquals(response.headers.get("X-Frame-Options"), "DENY");
  assertEquals(response.headers.get("Cache-Control"), "no-store");
  assertEquals(await response.json(), { ok: true });
});

Deno.test("internal errors never leak their message to clients", async () => {
  const response = errorResponse(new Error("connection string leaked"), { requestId: "req-1" });
  const body = await response.json();
  assertEquals(response.status, 500);
  assertEquals(body.error.code, "internal_error");
  assertEquals(body.error.message, "Something went wrong on our side");
  assertEquals(body.request_id, "req-1");
});

Deno.test("client errors keep their message and status", async () => {
  const response = errorResponse(forbidden("Staff access only"));
  const body = await response.json();
  assertEquals(response.status, 403);
  assertEquals(body.error.code, "forbidden");
  assertEquals(body.error.message, "Staff access only");
});

Deno.test("configuration gaps surface as 503 not_configured", async () => {
  const response = errorResponse(notConfigured("Set AI_API_KEY"));
  assertEquals(response.status, 503);
  assertEquals((await response.json()).error.code, "not_configured");
});

Deno.test("unknown errors map to internal_error", () => {
  assertEquals(toApiError("boom").code, "internal_error");
  assertEquals(toApiError(new ApiError("x", "y", 418)).status, 418);
});

Deno.test("methodNotAllowed advertises the allowed verbs", async () => {
  const response = methodNotAllowed(["GET", "POST"]);
  assertEquals(response.status, 405);
  assertEquals((await response.json()).error.message, "Use GET, POST");
});
