/**
 * Database and domain types shared by the website and the Android client.
 * Generated from the Supabase schema; regenerate with `npm run types:generate`
 * once a project is linked (see docs/DEVELOPMENT_SETUP.md).
 */

export type AppRole =
  | "member"
  | "premium_member"
  | "instructor"
  | "mentor"
  | "moderator"
  | "administrator"
  | "super_administrator";

export type ThemePreference = "dark" | "light" | "system";

export interface Profile {
  id: string;
  username: string;
  display_name: string;
  avatar_path: string | null;
  bio: string | null;
  headline: string | null;
  country: string | null;
  timezone: string;
  locale: string;
  website_url: string | null;
  is_private: boolean;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserSettings {
  theme: ThemePreference;
  language: string;
  reduce_motion: boolean;
  email_notifications: boolean;
  push_notifications: boolean;
  marketing_emails: boolean;
  notification_digest: "off" | "daily" | "weekly";
}

export interface SessionUser {
  id: string;
  email: string | null;
  profile: Profile;
  roles: AppRole[];
  permissions: string[];
}

export interface ApiResult<T> {
  data: T | null;
  error: { code: string; message: string; details?: unknown } | null;
}
