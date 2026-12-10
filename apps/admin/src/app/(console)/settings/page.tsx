import type { Metadata } from "next";
import { requireStaffSession } from "@/lib/require-staff";
import { ModulePlaceholder } from "@/components/module-placeholder";

export const metadata: Metadata = { title: "System settings" };

export default async function SettingsPage() {
  await requireStaffSession("settings.manage");

  return (
    <ModulePlaceholder
      title="System settings"
      summary="Feature flags, platform defaults and operational switches. The tables and permissions exist; the editing interface does not."
      ready={[
        "feature_flags and system_settings tables with staff-only RLS",
        "settings.manage permission, checked here and by the database",
        "Audit logging for privileged changes",
      ]}
      missing={[
        "Feature flag editor with rollout notes",
        "Platform default editor (maintenance mode, signup switches)",
        "Change history with diffs and rollback",
      ]}
    />
  );
}
