import Link from "next/link";
import { Logo } from "@/components/logo";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-surface/40">
      <div className="cx-container flex flex-col gap-6 py-10 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Logo />
          <p className="max-w-xs text-xs text-content-muted">
            Professional cybersecurity education, hands-on labs and a community of practitioners.
          </p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-content-secondary">
          <Link href="/#platform" className="hover:text-content">Platform</Link>
          <Link href="/login" className="hover:text-content">Sign in</Link>
          <Link href="/register" className="hover:text-content">Create account</Link>
          <span className="text-content-muted">© {new Date().getFullYear()} CyberX</span>
        </nav>
      </div>
    </footer>
  );
}
