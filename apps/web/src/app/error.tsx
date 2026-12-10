"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function ErrorBoundary({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-danger">Error</p>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight text-content">Something went wrong</h1>
      <p className="mt-2 max-w-sm text-sm text-content-secondary">
        The page could not be rendered. Try again, and if it keeps happening contact support with the reference below.
      </p>
      {error.digest ? <p className="mt-2 font-mono text-[11px] text-content-muted">ref {error.digest}</p> : null}
      <div className="mt-6 flex gap-3">
        <Button onClick={reset}>Try again</Button>
        <Link href="/"><Button variant="secondary">Home</Button></Link>
      </div>
    </main>
  );
}
