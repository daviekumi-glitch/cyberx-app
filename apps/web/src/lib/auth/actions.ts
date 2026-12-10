"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  forgotPasswordRequestSchema,
  loginRequestSchema,
  profileUpdateSchema,
  registerRequestSchema,
  resetPasswordRequestSchema,
  settingsUpdateSchema,
} from "@cyberx/api-contracts";
import { getServerSupabase } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/env";
import { safeNextPath } from "@/lib/utils";

export type ActionResult =
  | { ok: true; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };

function fieldErrors(error: z.ZodError): Record<string, string[]> {
  return error.flatten().fieldErrors as Record<string, string[]>;
}

const GENERIC_CREDENTIALS_ERROR = "That email and password combination is not correct.";

export async function signInAction(formData: FormData): Promise<ActionResult> {
  const parsed = loginRequestSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { ok: false, error: "Check the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  }

  const supabase = await getServerSupabase();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    if (error.message.toLowerCase().includes("email not confirmed")) {
      return { ok: false, error: "Confirm your email address before signing in." };
    }
    return { ok: false, error: GENERIC_CREDENTIALS_ERROR };
  }

  revalidatePath("/", "layout");
  redirect(safeNextPath(formData.get("next") as string | null));
}

export async function signUpAction(formData: FormData): Promise<ActionResult> {
  const parsed = registerRequestSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    display_name: formData.get("display_name"),
    username: formData.get("username") || undefined,
  });
  if (!parsed.success) {
    return { ok: false, error: "Check the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  }

  const supabase = await getServerSupabase();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${siteUrl()}/auth/callback?next=/onboarding`,
      data: {
        display_name: parsed.data.display_name,
        ...(parsed.data.username ? { username: parsed.data.username } : {}),
      },
    },
  });

  if (error) {
    if (error.message.toLowerCase().includes("already registered")) {
      return { ok: false, error: "An account with that email already exists. Try signing in instead." };
    }
    return { ok: false, error: "We could not create your account. Please try again." };
  }

  if (data.session) {
    redirect("/onboarding");
  }

  return {
    ok: true,
    message: "Check your inbox to confirm your email address, then sign in.",
  };
}

export async function signOutAction(): Promise<void> {
  const supabase = await getServerSupabase();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}

export async function requestPasswordResetAction(formData: FormData): Promise<ActionResult> {
  const parsed = forgotPasswordRequestSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return { ok: false, error: "Enter a valid email address.", fieldErrors: fieldErrors(parsed.error) };
  }

  const supabase = await getServerSupabase();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${siteUrl()}/auth/callback?next=/reset-password`,
  });

  // Always report success so the endpoint cannot be used to enumerate accounts.
  return { ok: true, message: "If that address has an account, a reset link is on its way." };
}

export async function updatePasswordAction(formData: FormData): Promise<ActionResult> {
  const parsed = resetPasswordRequestSchema.safeParse({ password: formData.get("password") });
  if (!parsed.success) {
    return { ok: false, error: "Choose a stronger password.", fieldErrors: fieldErrors(parsed.error) };
  }

  const supabase = await getServerSupabase();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return { ok: false, error: "Your reset link has expired. Request a new one." };
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    return { ok: false, error: "We could not update your password. Request a new reset link." };
  }

  redirect("/dashboard");
}

export async function updateProfileAction(formData: FormData): Promise<ActionResult> {
  const raw = {
    display_name: formData.get("display_name") || undefined,
    bio: formData.get("bio") === "" ? null : formData.get("bio") || undefined,
    headline: formData.get("headline") === "" ? null : formData.get("headline") || undefined,
    website_url: formData.get("website_url") === "" ? null : formData.get("website_url") || undefined,
    country: formData.get("country") || undefined,
    timezone: formData.get("timezone") || undefined,
  };

  const parsed = profileUpdateSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Check the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  }

  const supabase = await getServerSupabase();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) redirect("/login");

  const { error } = await supabase.from("profiles").update(parsed.data).eq("id", userData.user.id);
  if (error) {
    if (error.code === "23505") return { ok: false, error: "That username is already taken." };
    return { ok: false, error: "We could not save your profile." };
  }

  revalidatePath("/profile");
  revalidatePath("/dashboard");
  return { ok: true, message: "Profile updated." };
}

export async function updateSettingsAction(formData: FormData): Promise<ActionResult> {
  const parsed = settingsUpdateSchema.safeParse({
    theme: formData.get("theme") || undefined,
    email_notifications: formData.get("email_notifications") === "on",
    push_notifications: formData.get("push_notifications") === "on",
    marketing_emails: formData.get("marketing_emails") === "on",
    notification_digest: (formData.get("notification_digest") as string) || undefined,
  });
  if (!parsed.success) {
    return { ok: false, error: "Check the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  }

  const supabase = await getServerSupabase();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) redirect("/login");

  const { error } = await supabase.from("user_settings").update(parsed.data).eq("user_id", userData.user.id);
  if (error) return { ok: false, error: "We could not save your settings." };

  revalidatePath("/settings");
  return { ok: true, message: "Settings saved." };
}

export async function completeOnboardingAction(formData: FormData): Promise<ActionResult> {
  const supabase = await getServerSupabase();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) redirect("/login");

  const timezone = z.string().min(1).max(64).safeParse(formData.get("timezone"));
  const { error } = await supabase
    .from("profiles")
    .update({
      onboarding_completed: true,
      ...(timezone.success ? { timezone: timezone.data } : {}),
    })
    .eq("id", userData.user.id);

  if (error) return { ok: false, error: "We could not finish setup. Try again." };

  revalidatePath("/dashboard");
  redirect("/dashboard");
}

export async function deleteAccountAction(formData: FormData): Promise<ActionResult> {
  const confirm = formData.get("confirm");
  if (confirm !== "DELETE") {
    return { ok: false, error: 'Type DELETE exactly to confirm.' };
  }

  const supabase = await getServerSupabase();
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) redirect("/login");

  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!baseUrl) return { ok: false, error: "Supabase is not configured." };

  const response = await fetch(`${baseUrl.replace(/\/$/, "")}/functions/v1/account`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
    body: JSON.stringify({ action: "delete", confirm: "DELETE" }),
  });

  if (!response.ok) {
    return { ok: false, error: "We could not start the account deletion. Contact support." };
  }

  await supabase.auth.signOut();
  redirect("/?deleted=1");
}
