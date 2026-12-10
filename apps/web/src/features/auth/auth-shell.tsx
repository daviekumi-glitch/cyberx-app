import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center px-5 py-12">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[420px] cx-aurora" />
      <div className="relative w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Link href="/" aria-label="CyberX home" className="rounded-lg">
            <Logo />
          </Link>
        </div>
        <div className="cx-card p-6 sm:p-8">
          <div className="mb-6 space-y-1.5">
            <h1 className="text-xl font-semibold tracking-tight text-content">{title}</h1>
            <p className="text-sm text-content-secondary">{subtitle}</p>
          </div>
          {children}
        </div>
        {footer ? <div className="mt-6 text-center text-sm text-content-secondary">{footer}</div> : null}
      </div>
    </main>
  );
}
