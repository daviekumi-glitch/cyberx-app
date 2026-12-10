"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { getBrowserSupabase } from "@/lib/supabase/client";

export function SignOutButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        startTransition(async () => {
          await getBrowserSupabase().auth.signOut();
          router.replace("/login");
          router.refresh();
        });
      }}
      className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-content-secondary transition-colors hover:bg-surface-raised hover:text-content disabled:opacity-60"
    >
      {pending ? "Signing out…" : "Sign out"}
    </button>
  );
}
