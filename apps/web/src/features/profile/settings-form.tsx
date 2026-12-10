"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Switch } from "@/components/ui/switch";
import { ThemeToggle } from "@/components/theme-toggle";
import { updateSettingsAction } from "@/lib/auth/actions";
import { useAction } from "@/lib/use-action";

export interface SettingsValues {
  email_notifications: boolean;
  push_notifications: boolean;
  marketing_emails: boolean;
  notification_digest: "off" | "daily" | "weekly";
}

export function SettingsForm({ initial }: { initial: SettingsValues }) {
  const { pending, result, run } = useAction();
  const [values, setValues] = useState(initial);

  function onSubmit(formData: FormData) {
    run(updateSettingsAction, formData);
  }

  return (
    <form action={onSubmit} className="space-y-6">
      {result?.ok ? <Alert tone="success">{result.message}</Alert> : null}
      {result && !result.ok ? <Alert tone="error">{result.error}</Alert> : null}

      <div className="flex items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <p className="text-sm font-medium text-content">Appearance</p>
          <p className="text-xs text-content-secondary">Stored per device and remembered on your next visit.</p>
        </div>
        <ThemeToggle />
      </div>

      <div className="divide-y divide-border">
        <Switch
          label="Email notifications"
          description="Course updates, moderation outcomes and account notices."
          checked={values.email_notifications}
          onChange={(checked) => setValues((current) => ({ ...current, email_notifications: checked }))}
        />
        <Switch
          label="Push notifications"
          description="Requires the Android app and a registered device."
          checked={values.push_notifications}
          onChange={(checked) => setValues((current) => ({ ...current, push_notifications: checked }))}
        />
        <Switch
          label="Product emails"
          description="Occasional announcements about new courses and labs."
          checked={values.marketing_emails}
          onChange={(checked) => setValues((current) => ({ ...current, marketing_emails: checked }))}
        />
      </div>

      {(["email_notifications", "push_notifications", "marketing_emails"] as const).map((key) =>
        values[key] ? <input key={key} type="hidden" name={key} value="on" /> : null,
      )}

      <div>
        <label htmlFor="notification_digest" className="mb-1.5 block text-sm font-medium text-content">
          Notification digest
        </label>
        <select
          id="notification_digest"
          name="notification_digest"
          value={values.notification_digest}
          onChange={(event) =>
            setValues((current) => ({ ...current, notification_digest: event.target.value as SettingsValues["notification_digest"] }))
          }
          className="h-11 w-full max-w-xs rounded-xl border border-border bg-surface px-3 text-sm text-content focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
        >
          <option value="off">Off</option>
          <option value="daily">Daily summary</option>
          <option value="weekly">Weekly summary</option>
        </select>
      </div>

      <Button type="submit" loading={pending}>
        Save settings
      </Button>
    </form>
  );
}
