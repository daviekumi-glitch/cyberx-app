"use client";

import { useEffect } from "react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // Replace with a Sentry capture once DSN configuration is supplied.
    console.error("admin route error", { message: error.message, digest: error.digest });
  }, [error]);

  return (
    <main className="grid min-h-dvh place-items-center px-4 py-10">
      <div className="cx-card w-full max-w-md p-6 text-center">
        <p className="cx-eyebrow">Error</p>
        <h1 className="mt-1 text-lg font-semibold text-content">Something went wrong</h1>
        <p className="mt-2 text-sm text-content-secondary">
          The console could not complete that request. Nothing was changed.
        </p>
        {error.digest ? <p className="mt-2 font-mono text-[11px] text-content-muted">Reference: {error.digest}</p> : null}
        <button
          type="button"
          onClick={reset}
          className="mt-5 inline-flex h-10 items-center justify-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground"
        >
          Try again
        </button>
      </div>
    </main>
  );
}
