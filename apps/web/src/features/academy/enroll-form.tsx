"use client";

import Link from "next/link";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useAction } from "@/lib/use-action";
import { enrollAction } from "./actions";

export function EnrollForm({
  slug,
  signedIn,
  label = "Enrol now",
}: {
  slug: string;
  signedIn: boolean;
  label?: string;
}) {
  const { pending, result, run } = useAction();

  if (!signedIn) {
    return (
      <Link href={`/login?next=${encodeURIComponent(`/academy/${slug}`)}`}>
        <Button fullWidth>Sign in to enrol</Button>
      </Link>
    );
  }

  return (
    <form action={(formData) => run(enrollAction, formData)} className="space-y-2">
      <input type="hidden" name="course_slug" value={slug} />
      {result && !result.ok ? <Alert tone="error">{result.error}</Alert> : null}
      <Button type="submit" fullWidth loading={pending}>
        {label}
      </Button>
    </form>
  );
}
