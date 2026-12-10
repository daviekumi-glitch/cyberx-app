"use server";

import { revalidatePath } from "next/cache";
import {
  adminListUsersQuerySchema,
  adminUserSchema,
  roleChangeRequestSchema,
  userSuspensionRequestSchema,
  type AdminUser,
} from "@cyberx/api-contracts";
import { callEdgeFunction } from "@/lib/edge";

export interface UsersPage {
  items: AdminUser[];
  total: number;
  limit: number;
  offset: number;
}

export type UsersActionResult = { ok: true; data: UsersPage } | { ok: false; error: string };
export type MutationResult = { ok: true } | { ok: false; error: string };

/**
 * Lists accounts through the `admin-users` Edge Function. The function requires
 * staff status, AAL2 and `users.read`; the console cannot widen that.
 */
export async function listUsersAction(input: {
  limit?: string;
  offset?: string;
  search?: string;
}): Promise<UsersActionResult> {
  const parsed = adminListUsersQuerySchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Those filters are not valid." };
  }

  const query: Record<string, string> = {
    limit: String(parsed.data.limit),
    offset: String(parsed.data.offset),
  };
  if (parsed.data.search) query.search = parsed.data.search;

  const result = await callEdgeFunction<UsersPage>("admin-users", { method: "GET", query });
  if (!result.ok) return { ok: false, error: result.error.message };

  // Validate the wire format before it reaches a component.
  const items = Array.isArray(result.data.items) ? result.data.items : [];
  const checked: AdminUser[] = [];
  for (const item of items) {
    const parsedUser = adminUserSchema.safeParse(item);
    if (parsedUser.success) checked.push(parsedUser.data);
  }

  return {
    ok: true,
    data: {
      items: checked,
      total: result.data.total ?? checked.length,
      limit: result.data.limit ?? parsed.data.limit,
      offset: result.data.offset ?? parsed.data.offset,
    },
  };
}

/**
 * Grants or revokes a role. The Edge Function requires `roles.manage`, refuses
 * staff-role changes from anyone who is not a super administrator, and writes an
 * audit entry. The console only forwards the staff member's own token.
 */
export async function changeRoleAction(formData: FormData): Promise<MutationResult> {
  const parsed = roleChangeRequestSchema.safeParse({
    action: formData.get("action"),
    user_id: formData.get("user_id"),
    role: formData.get("role"),
  });

  if (!parsed.success) return { ok: false, error: "That role change is not valid." };

  const result = await callEdgeFunction<{ status: string }>("admin-users", {
    method: "POST",
    body: parsed.data,
  });

  if (!result.ok) return { ok: false, error: result.error.message };

  revalidatePath("/users");
  return { ok: true };
}

/** Suspends or restores an account via the same trusted function. */
export async function suspendUserAction(formData: FormData): Promise<MutationResult> {
  const parsed = userSuspensionRequestSchema.safeParse({
    action: formData.get("action"),
    user_id: formData.get("user_id"),
    reason: formData.get("reason"),
  });

  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "That request is not valid." };

  const result = await callEdgeFunction<{ status: string }>("admin-users", {
    method: "POST",
    body: parsed.data,
  });

  if (!result.ok) return { ok: false, error: result.error.message };

  revalidatePath("/users");
  return { ok: true };
}
