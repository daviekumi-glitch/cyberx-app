import Link from "next/link";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <Logo />
      <p className="mt-8 font-mono text-xs uppercase tracking-[0.2em] text-content-muted">404</p>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight text-content">That page does not exist</h1>
      <p className="mt-2 max-w-sm text-sm text-content-secondary">
        The link may be old, or the page may have moved. Start from the dashboard or the home page.
      </p>
      <div className="mt-6 flex gap-3">
        <Link href="/"><Button variant="secondary">Home</Button></Link>
        <Link href="/dashboard"><Button>Dashboard</Button></Link>
      </div>
    </main>
  );
}
