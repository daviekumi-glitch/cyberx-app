import Link from "next/link";
import { Logo } from "@/components/logo";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-md text-center">
        <div className="mb-6 flex justify-center">
          <Logo showWordmark={false} />
        </div>
        <p className="cx-eyebrow">404</p>
        <h1 className="mt-1 text-xl font-semibold tracking-tight text-content">Page not found</h1>
        <p className="mt-2 text-sm text-content-secondary">
          That screen does not exist in the staff console.
        </p>
        <Link
          href="/dashboard"
          className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground"
        >
          Back to overview
        </Link>
      </div>
    </main>
  );
}
