import { AdminShell } from "@/components/admin-shell";
import { requireStaffSession } from "@/lib/require-staff";

/**
 * Staff-only layout. `requireStaffSession` re-reads the role from Postgres and
 * requires AAL2 on every request, so a forged cookie or a stale tab cannot reach
 * the console: the redirect happens on the server before any child renders.
 */
export default async function ConsoleLayout({ children }: { children: React.ReactNode }) {
  // The overview only needs any staff permission; pages below declare their own.
  const { session } = await requireStaffSession("audit.read");

  return <AdminShell session={session}>{children}</AdminShell>;
}
