"use client";

import { useState, useTransition } from "react";
import type { AdminUser, AppRole } from "@cyberx/api-contracts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Alert } from "@/components/ui/alert";
import { changeRoleAction, suspendUserAction } from "@/features/users/actions";
import { formatDate, humanise, relativeTime } from "@/lib/utils";

const ASSIGNABLE_ROLES: AppRole[] = [
  "member",
  "premium_member",
  "instructor",
  "mentor",
  "moderator",
  "administrator",
  "super_administrator",
];

const STAFF_ROLES: AppRole[] = ["moderator", "administrator", "super_administrator"];

interface Props {
  users: AdminUser[];
  total: number;
  limit: number;
  offset: number;
  search: string;
  canManageRoles: boolean;
  canSuspend: boolean;
  isSuperAdmin: boolean;
  currentUserId: string;
}

export function UsersTable({
  users,
  total,
  limit,
  offset,
  search,
  canManageRoles,
  canSuspend,
  isSuperAdmin,
  currentUserId,
}: Props) {
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ tone: "error" | "success"; message: string } | null>(null);
  const [openRow, setOpenRow] = useState<string | null>(null);

  function mutate(run: (data: FormData) => Promise<{ ok: boolean; error?: string }>, formData: FormData, success: string) {
    setFeedback(null);
    startTransition(async () => {
      const result = await run(formData);
      if (!result.ok) {
        setFeedback({ tone: "error", message: result.error ?? "The change was refused." });
        return;
      }
      setFeedback({ tone: "success", message: success });
      setOpenRow(null);
    });
  }

  if (users.length === 0) {
    return (
      <div className="p-6">
        {feedback ? (
          <div className="mb-3">
            <Alert tone={feedback.tone === "error" ? "error" : "success"}>{feedback.message}</Alert>
          </div>
        ) : null}
        <EmptyState
          title={search ? "No accounts match that search" : "No accounts yet"}
          description={
            search
              ? "Try a different email, username or display name."
              : "Accounts appear here once members register on the public site."
          }
        />
      </div>
    );
  }

  const page = Math.floor(offset / limit) + 1;
  const lastPage = Math.max(1, Math.ceil(total / limit));

  return (
    <div>
      {feedback ? (
        <div className="border-b border-border p-4">
          <Alert tone={feedback.tone === "error" ? "error" : "success"}>{feedback.message}</Alert>
        </div>
      ) : null}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-border text-left">
              <th scope="col" className="px-4 py-3 font-medium text-content-secondary">Account</th>
              <th scope="col" className="px-4 py-3 font-medium text-content-secondary">Roles</th>
              <th scope="col" className="px-4 py-3 font-medium text-content-secondary">Joined</th>
              <th scope="col" className="px-4 py-3 font-medium text-content-secondary">Status</th>
              <th scope="col" className="px-4 py-3 text-right font-medium text-content-secondary">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => {
              const open = openRow === user.id;
              return (
                <tr key={user.id} className="border-b border-border/70 align-top">
                  <td className="px-4 py-3">
                    <p className="font-medium text-content">{user.display_name || "—"}</p>
                    <p className="text-xs text-content-muted">@{user.username || "unknown"}</p>
                    <p className="text-xs text-content-muted">{user.email ?? "no email"}</p>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {user.roles.length === 0 ? <span className="text-xs text-content-muted">no roles</span> : null}
                      {user.roles.map((role) => (
                        <Badge key={role} tone={STAFF_ROLES.includes(role) ? "primary" : "neutral"}>
                          {humanise(role)}
                        </Badge>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-content-muted">{formatDate(user.created_at)}</td>
                  <td className="px-4 py-3">
                    {user.deactivated_at ? (
                      <Badge tone="danger">Deactivated</Badge>
                    ) : (
                      <Badge tone="neutral">Active</Badge>
                    )}
                    <p className="mt-1 text-[11px] text-content-muted">Seen {relativeTime(user.last_seen_at)}</p>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => setOpenRow(open ? null : user.id)}
                      aria-expanded={open}
                    >
                      {open ? "Close" : "Manage"}
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {openRow ? (
        <ManagePanel
          user={users.find((user) => user.id === openRow)!}
          pending={pending}
          isSelf={openRow === currentUserId}
          canManageRoles={canManageRoles}
          canSuspend={canSuspend}
          isSuperAdmin={isSuperAdmin}
          onRoleChange={(formData) => mutate(changeRoleAction, formData, "Role updated.")}
          onSuspension={(formData) => mutate(suspendUserAction, formData, "Account status updated.")}
        />
      ) : null}

      <div className="flex items-center justify-between gap-3 px-4 py-3 text-xs text-content-muted">
        <span>
          Page {page} of {lastPage} · {total} account{total === 1 ? "" : "s"}
        </span>
        <div className="flex gap-2">
          <PagerLink offset={offset - limit} disabled={offset === 0} search={search} label="Previous" />
          <PagerLink offset={offset + limit} disabled={offset + limit >= total} search={search} label="Next" />
        </div>
      </div>
    </div>
  );
}

function PagerLink({
  offset,
  disabled,
  search,
  label,
}: {
  offset: number;
  disabled: boolean;
  search: string;
  label: string;
}) {
  if (disabled) {
    return <span className="rounded-lg border border-border px-2.5 py-1.5 opacity-50">{label}</span>;
  }
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  if (offset > 0) params.set("offset", String(offset));
  return (
    <a href={`/users${params.toString() ? `?${params}` : ""}`} className="rounded-lg border border-border px-2.5 py-1.5 text-content hover:border-primary/50 hover:text-primary">
      {label}
    </a>
  );
}

function ManagePanel({
  user,
  pending,
  isSelf,
  canManageRoles,
  canSuspend,
  isSuperAdmin,
  onRoleChange,
  onSuspension,
}: {
  user: AdminUser;
  pending: boolean;
  isSelf: boolean;
  canManageRoles: boolean;
  canSuspend: boolean;
  isSuperAdmin: boolean;
  onRoleChange: (formData: FormData) => void;
  onSuspension: (formData: FormData) => void;
}) {
  return (
    <div className="border-t border-border bg-surface-raised/40 p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-content-muted">Manage {user.display_name || user.username}</p>

      {!canManageRoles && !canSuspend ? (
        <p className="mt-2 text-sm text-content-secondary">
          Your role can view accounts but not change them.
        </p>
      ) : null}

      {canManageRoles ? (
        <div className="mt-3 space-y-2">
          <div className="flex flex-wrap gap-1.5">
            {ASSIGNABLE_ROLES.filter((role) => !user.roles.includes(role)).map((role) => {
              const blocked = STAFF_ROLES.includes(role) && !isSuperAdmin;
              return (
                <form
                  key={`assign-${role}`}
                  onSubmit={(event) => {
                    event.preventDefault();
                    onRoleChange(new FormData(event.currentTarget));
                  }}
                >
                  <input type="hidden" name="action" value="assign_role" />
                  <input type="hidden" name="user_id" value={user.id} />
                  <input type="hidden" name="role" value={role} />
                  <Button
                    type="submit"
                    size="sm"
                    variant="ghost"
                    disabled={pending || blocked}
                    title={blocked ? "Only a super administrator can grant staff roles" : undefined}
                  >
                    + {humanise(role)}
                  </Button>
                </form>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {user.roles.map((role) => {
              const blocked = STAFF_ROLES.includes(role) && !isSuperAdmin;
              return (
                <form
                  key={`revoke-${role}`}
                  onSubmit={(event) => {
                    event.preventDefault();
                    onRoleChange(new FormData(event.currentTarget));
                  }}
                >
                  <input type="hidden" name="action" value="revoke_role" />
                  <input type="hidden" name="user_id" value={user.id} />
                  <input type="hidden" name="role" value={role} />
                  <Button type="submit" size="sm" variant="secondary" disabled={pending || blocked} title={blocked ? "Only a super administrator can revoke staff roles" : undefined}>
                    − {humanise(role)}
                  </Button>
                </form>
              );
            })}
          </div>
        </div>
      ) : null}

      {canSuspend ? (
        <div className="mt-4">
          {isSelf ? (
            <p className="text-xs text-content-muted">You cannot suspend your own account.</p>
          ) : (
            <form
              className="flex flex-col gap-2 sm:flex-row sm:items-end"
              onSubmit={(event) => {
                event.preventDefault();
                onSuspension(new FormData(event.currentTarget));
              }}
            >
              <input type="hidden" name="user_id" value={user.id} />
              <input type="hidden" name="action" value={user.deactivated_at ? "restore" : "suspend"} />
              <div className="flex-1">
                <label htmlFor={`reason-${user.id}`} className="mb-1 block text-xs font-medium text-content-secondary">
                  Reason (recorded in the audit log)
                </label>
                <input
                  id={`reason-${user.id}`}
                  name="reason"
                  required
                  minLength={3}
                  maxLength={500}
                  defaultValue={user.deactivated_at ? "Restoring access at staff request" : ""}
                  placeholder="Explain why this account is being actioned"
                  className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm text-content placeholder:text-content-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
                />
              </div>
              <Button type="submit" size="sm" variant={user.deactivated_at ? "primary" : "danger"} loading={pending}>
                {user.deactivated_at ? "Restore access" : "Suspend"}
              </Button>
            </form>
          )}
        </div>
      ) : null}
    </div>
  );
}
