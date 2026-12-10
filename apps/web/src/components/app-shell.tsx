import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { signOutAction } from "@/lib/auth/actions";

const NAV = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/academy", label: "Academy" },
  { href: "/profile", label: "Profile" },
  { href: "/settings", label: "Settings" },
];

export function AppShell({
  displayName,
  username,
  roles,
  children,
}: {
  displayName: string;
  username: string;
  roles: string[];
  children: ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-xl">
        <div className="cx-container flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link href="/dashboard" aria-label="CyberX dashboard" className="rounded-lg">
              <Logo />
            </Link>
            <nav aria-label="App" className="hidden items-center gap-1 sm:flex">
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rounded-lg px-3 py-2 text-sm text-content-secondary transition-colors hover:text-content"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden md:block">
              <ThemeToggle />
            </div>
            <div className="hidden text-right sm:block">
              <p className="text-xs font-medium leading-tight text-content">{displayName}</p>
              <p className="text-[11px] leading-tight text-content-muted">@{username} · {roles[0] ?? "member"}</p>
            </div>
            <form action={signOutAction}>
              <Button type="submit" variant="secondary" size="sm">
                Sign out
              </Button>
            </form>
          </div>
        </div>
        <nav aria-label="App" className="cx-container flex gap-1 overflow-x-auto pb-2 sm:hidden">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="rounded-lg px-3 py-1.5 text-sm text-content-secondary">
              {item.label}
            </Link>
          ))}
        </nav>
      </header>
      <main id="main" className="cx-container py-8">
        {children}
      </main>
    </div>
  );
}
