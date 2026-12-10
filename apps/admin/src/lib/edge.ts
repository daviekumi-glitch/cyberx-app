import { getServerSupabase } from "@/lib/supabase/server";
import { functionsUrl } from "@/lib/env";

export interface EdgeError {
  code: string;
  message: string;
  details?: unknown;
}

export type EdgeResult<T> = { ok: true; data: T } | { ok: false; error: EdgeError; status: number };

/**
 * Calls a trusted Edge Function with the staff member's own access token.
 * Privileged operations live behind these functions, never in the browser: the
 * console holds no service-role key and cannot bypass the function's checks.
 */
export async function callEdgeFunction<T>(
  name: string,
  init: { method?: "GET" | "POST" | "PATCH" | "DELETE"; body?: unknown; query?: Record<string, string> } = {},
): Promise<EdgeResult<T>> {
  const supabase = await getServerSupabase();
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;

  if (!token) {
    return { ok: false, status: 401, error: { code: "unauthorized", message: "Your session has expired." } };
  }

  const url = new URL(functionsUrl(name));
  if (init.query) {
    for (const [key, value] of Object.entries(init.query)) url.searchParams.set(key, value);
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method: init.method ?? "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      cache: "no-store",
    });
  } catch {
    return {
      ok: false,
      status: 503,
      error: { code: "network_error", message: "Could not reach the CyberX backend." },
    };
  }

  const text = await response.text();
  let payload: unknown = null;
  if (text) {
    try {
      payload = JSON.parse(text) as unknown;
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const body = payload as { error?: EdgeError } | null;
    return {
      ok: false,
      status: response.status,
      error: body?.error ?? { code: "request_failed", message: "The request was refused." },
    };
  }

  return { ok: true, data: payload as T };
}
