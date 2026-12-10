import type { Metadata } from "next";
import { requireStaffSession } from "@/lib/require-staff";
import { ModulePlaceholder } from "@/components/module-placeholder";

export const metadata: Metadata = { title: "Moderation" };

export default async function ModerationPage() {
  await requireStaffSession("moderation.read");

  return (
    <ModulePlaceholder
      title="Moderation"
      summary="The reports queue, content actions and appeals. Reports and moderation actions are recorded and readable, but there is no working queue interface yet."
      ready={[
        "reports and moderation_actions tables with audit linkage",
        "moderation.read and moderation.act permissions",
        "RLS that keeps moderation history away from ordinary members",
        "Post, comment and message visibility policies that actions will act on",
      ]}
      missing={[
        "Reports queue with filtering by target and severity",
        "Action dialogs (hide, remove, warn, ban) with required reasons",
        "Appeal handling and notification delivery to the affected member",
      ]}
    />
  );
}
