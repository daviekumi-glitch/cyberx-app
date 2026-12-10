"use client";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ background: "#090D0B", color: "#F4F7F5", fontFamily: "system-ui, sans-serif" }}>
        <main style={{ display: "grid", placeItems: "center", minHeight: "100dvh", padding: 24, textAlign: "center" }}>
          <div>
            <h1 style={{ fontSize: 22, marginBottom: 8 }}>CyberX could not load</h1>
            <p style={{ color: "#8B96A0", fontSize: 14, maxWidth: 380, margin: "0 auto 20px" }}>
              A critical error stopped the application. Reloading usually fixes it.
            </p>
            {error.digest ? <p style={{ color: "#5F6B63", fontSize: 11, marginBottom: 16 }}>ref {error.digest}</p> : null}
            <button
              onClick={reset}
              style={{ background: "#16C784", color: "#04120B", border: 0, borderRadius: 12, padding: "10px 18px", fontWeight: 600 }}
            >
              Reload
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
