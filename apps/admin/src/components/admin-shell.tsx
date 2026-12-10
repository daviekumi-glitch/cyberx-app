import type { ReactNode } from "react";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { SidebarNav } from "@/components/sidebar-nav";
import { SignOutButton } from "@/components/sign-out-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { navFor } from "@/permissions/navigation";
import type { StaffSession } from "@/permissions/access";
import { humanise } from "@/lib/utils";

export function AdminShell({
  session,
  children,
}: {
  session: StaffSession;
  children: ReactNode;
}) {
  const items = navFor(session.permissions);
  const primaryRole = session.roles[0] ?? "staff";

  return (
    <div className="min-h-dvh bg-background lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="hidden border-r border-border bg-surface/60 lg:flex lg:flex-col lg:justify-between">
        <div className="p-4">
          <Logo />
          <div className="mt-6">
            <SidebarNav items={items} />
          </div>
        </div>
        <div className="border-t border-border p-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-content-muted">Signed in as</p>
          <p className="mt-1 truncate text-sm font-medium text-content">{session.email ?? session.userId.slice(0, 8)}</p>
          <div className="mt-2 flex flex-wrap gap-1">
            <Badge tone="primary">{humanise(primaryRole)}</Badge>
            {session.aal === "aal2" ? <Badge tone="neutral">MFA verified</Badge> : null}
          </div>
          <div className="mt-3 flex items-center justify-between gap-2">
            <ThemeToggle />
            <SignOutButton />
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-20 border-b border-border bg-background/85 backdrop-blur lg:hidden">
          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <Logo showWordmark={false} />
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <SignOutButton />
            </div>
          </div>
          <div className="overflow-x-auto px-3 pb-2">
            <div className="flex gap-1">
              {items.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs text-content-secondary hover:bg-surface-raised hover:text-content"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-10">{children}</main>

        <footer className="border-t border-border px-4 py-4 text-[11px] text-content-muted sm:px-6 lg:px-8">
          CyberX staff console · privileged actions are recorded in the audit log.
        </footer>
      </div>
    </div>
  );
}
