"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { deleteAccountAction } from "@/lib/auth/actions";
import { useAction } from "@/lib/use-action";

export function DeleteAccount() {
  const { pending, result, run } = useAction();
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Delete account
      </Button>
    );
  }

  return (
    <form
      action={(formData) => run(deleteAccountAction, formData)}
      className="space-y-4 rounded-xl border border-danger/30 bg-danger/5 p-4"
    >
      {result && !result.ok ? <Alert tone="error">{result.error}</Alert> : null}
      <p className="text-sm text-content-secondary">
        This deactivates your account immediately and permanently deletes it after 30 days. Type{" "}
        <span className="font-mono text-content">DELETE</span> to confirm.
      </p>
      <Input label="Confirmation" name="confirm" placeholder="DELETE" autoComplete="off" />
      <div className="flex gap-2">
        <Button type="submit" variant="danger" loading={pending}>
          Delete my account
        </Button>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
