import type { Metadata } from "next";
import { requireStaffSession } from "@/lib/require-staff";
import { listUsersAction } from "@/features/users/actions";
import { UsersTable } from "@/features/users/users-table";
import { UsersSearch } from "@/features/users/users-search";
import { Card, CardContent } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";

export const metadata: Metadata = { title: "Users" };

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; offset?: string }>;
}) {
  const params = await searchParams;
  const { session } = await requireStaffSession("users.read");

  const result = await listUsersAction({
    search: params.search,
    offset: params.offset,
    limit: "25",
  });

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <p className="cx-eyebrow">People</p>
        <h1 className="text-2xl font-semibold tracking-tight text-content">Users</h1>
        <p className="text-sm text-content-secondary">
          Accounts, roles and suspensions. Role changes require <code className="font-mono text-xs">roles.manage</code>;
          staff roles can only be changed by a super administrator.
        </p>
      </header>

      <UsersSearch initialSearch={params.search ?? ""} />

      {!result.ok ? (
        <Alert tone="error" title="Could not load users">
          {result.error}
        </Alert>
      ) : (
        <Card>
          <CardContent className="p-0">
            <UsersTable
              users={result.data.items}
              total={result.data.total}
              limit={result.data.limit}
              offset={result.data.offset}
              search={params.search ?? ""}
              canManageRoles={session.permissions.includes("roles.manage")}
              canSuspend={session.permissions.includes("users.manage")}
              isSuperAdmin={session.roles.includes("super_administrator")}
              currentUserId={session.userId}
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
