import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { getServerSupabase } from "@/lib/supabase/server";

export default async function AuthenticatedLayout({ children }: { children: React.ReactNode }) {
  const supabase = await getServerSupabase();
  const { data: userData } = await supabase.auth.getUser();

  if (!userData.user) redirect("/login?error=session_expired");

  const [{ data: profile }, { data: roleRows }] = await Promise.all([
    supabase.from("profiles").select("id, username, display_name, onboarding_completed, deleted_at").eq("id", userData.user.id).maybeSingle(),
    supabase.from("user_roles").select("roles!inner(key)").eq("user_id", userData.user.id),
  ]);

  if (!profile || profile.deleted_at) redirect("/login?error=session_expired");

  const roles = (roleRows ?? []).flatMap((row) => {
    const embedded = (row as unknown as { roles: { key: string } | { key: string }[] }).roles;
    return Array.isArray(embedded) ? embedded.map((role) => role.key) : [embedded.key];
  });

  return (
    <AppShell displayName={profile.display_name} username={profile.username} roles={roles}>
      {children}
    </AppShell>
  );
}
