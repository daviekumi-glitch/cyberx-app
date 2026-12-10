import type { Metadata } from "next";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Alert } from "@/components/ui/alert";
import { requireStaffSession } from "@/lib/require-staff";
import { formatDateTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Audit log" };

const PAGE_SIZE = 30;

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<{ offset?: string }>;
}) {
  const params = await searchParams;
  const { supabase } = await requireStaffSession("audit.read");

  const offset = Math.max(0, Number.parseInt(params.offset ?? "0", 10) || 0);

  const { data, error, count } = await supabase
    .from("audit_logs")
    .select("id, action, target_type, target_id, actor_id, metadata, created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(offset, offset + PAGE_SIZE - 1);

  const entries = data ?? [];
  const total = count ?? entries.length;

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <p className="cx-eyebrow">Operations</p>
        <h1 className="text-2xl font-semibold tracking-tight text-content">Audit log</h1>
        <p className="text-sm text-content-secondary">
          Append-only record of privileged operations. Entries cannot be edited or deleted from the console; the
          database rejects both.
        </p>
      </header>

      {error ? (
        <Alert tone="error" title="Could not read the audit log">{error.message}</Alert>
      ) : entries.length === 0 ? (
        <EmptyState
          title="No audit entries yet"
          description="Role changes, suspensions and other privileged operations will be recorded here."
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-border text-left">
                    <th scope="col" className="px-4 py-3 font-medium text-content-secondary">When (UTC)</th>
                    <th scope="col" className="px-4 py-3 font-medium text-content-secondary">Action</th>
                    <th scope="col" className="px-4 py-3 font-medium text-content-secondary">Target</th>
                    <th scope="col" className="px-4 py-3 font-medium text-content-secondary">Actor</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((entry) => (
                    <tr key={entry.id} className="border-b border-border/70 align-top">
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-content-muted">
                        {formatDateTime(entry.created_at)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone="neutral">{entry.action}</Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-content-secondary">
                        <span className="text-content">{entry.target_type ?? "—"}</span>
                        {entry.target_id ? (
                          <span className="mt-0.5 block break-all font-mono text-[11px] text-content-muted">
                            {entry.target_id}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 break-all font-mono text-[11px] text-content-muted">
                        {entry.actor_id ?? "system"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between gap-3 px-4 py-3 text-xs text-content-muted">
              <span>
                Showing {offset + 1}–{Math.min(offset + PAGE_SIZE, total)} of {total}
              </span>
              <div className="flex gap-2">
                {offset > 0 ? (
                  <a
                    href={`/audit${offset - PAGE_SIZE > 0 ? `?offset=${offset - PAGE_SIZE}` : ""}`}
                    className="rounded-lg border border-border px-2.5 py-1.5 hover:border-primary/50 hover:text-primary"
                  >
                    Newer
                  </a>
                ) : null}
                {offset + PAGE_SIZE < total ? (
                  <a
                    href={`/audit?offset=${offset + PAGE_SIZE}`}
                    className="rounded-lg border border-border px-2.5 py-1.5 hover:border-primary/50 hover:text-primary"
                  >
                    Older
                  </a>
                ) : null}
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
