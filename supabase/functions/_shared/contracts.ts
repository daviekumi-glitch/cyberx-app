// GENERATED FILE — do not edit by hand.
// Source of truth: cyberx-app/packages/api-contracts/src/index.ts
// Regenerate with: node scripts/sync-contracts.mjs
/**
 * CyberX API contracts — the single authoritative source for request and
 * response shapes shared by the website, the Android app and the admin app.
 *
 * `scripts/sync-contracts.mjs` copies this file into
 * `supabase/functions/_shared/contracts.ts` (edge runtime) and into
 * `cyberx-admin/lib/contracts/index.ts`. CI fails when those copies drift.
 */
import { z } from "npm:zod@3.25.76";

export const API_VERSION = "2026-12-01";

/* ------------------------------------------------------------------ common */

export const uuidSchema = z.string().uuid();
export const emailSchema = z.string().trim().toLowerCase().email().max(254);
export const passwordSchema = z
  .string()
  .min(10, "Use at least 10 characters")
  .max(72, "Use at most 72 characters")
  .regex(/[a-z]/, "Include a lowercase letter")
  .regex(/[A-Z]/, "Include an uppercase letter")
  .regex(/[0-9]/, "Include a number");

export const errorCodeSchema = z.enum([
  "bad_request",
  "unauthorized",
  "forbidden",
  "not_found",
  "conflict",
  "validation_failed",
  "rate_limited",
  "not_configured",
  "method_not_allowed",
  "internal_error",
]);

export const apiErrorSchema = z.object({
  error: z.object({
    code: errorCodeSchema,
    message: z.string(),
    details: z.unknown().optional(),
  }),
  request_id: z.string().nullable().optional(),
});

export type ApiErrorBody = z.infer<typeof apiErrorSchema>;

export const paginationQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).default(0),
});

export const paginatedSchema = <T extends z.ZodTypeAny>(item: T) =>
  z.object({
    items: z.array(item),
    total: z.number().int().nonnegative(),
    limit: z.number().int().positive(),
    offset: z.number().int().nonnegative(),
  });

/* ------------------------------------------------------------------ identity */

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3)
  .max(30)
  .regex(/^[a-z0-9_]+$/, "Use lowercase letters, numbers and underscores only");

export const registerRequestSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  display_name: z.string().trim().min(1).max(60),
  username: usernameSchema.optional(),
});

export const loginRequestSchema = z.object({
  email: emailSchema,
  password: z.string().min(1),
});

export const forgotPasswordRequestSchema = z.object({
  email: emailSchema,
});

export const resetPasswordRequestSchema = z.object({
  password: passwordSchema,
});

export const profileUpdateSchema = z
  .object({
    display_name: z.string().trim().min(1).max(60).optional(),
    username: usernameSchema.optional(),
    bio: z.string().trim().max(500).nullable().optional(),
    headline: z.string().trim().max(120).nullable().optional(),
    country: z.string().trim().length(2).toUpperCase().nullable().optional(),
    timezone: z.string().trim().max(64).optional(),
    locale: z.string().trim().max(10).optional(),
    website_url: z.string().trim().url().max(200).nullable().optional(),
    is_private: z.boolean().optional(),
    onboarding_completed: z.boolean().optional(),
  })
  .strict();

export type ProfileUpdate = z.infer<typeof profileUpdateSchema>;

export const profileSchema = z.object({
  id: uuidSchema,
  username: z.string(),
  display_name: z.string(),
  avatar_path: z.string().nullable(),
  bio: z.string().nullable(),
  headline: z.string().nullable(),
  country: z.string().nullable(),
  timezone: z.string(),
  locale: z.string(),
  website_url: z.string().nullable(),
  is_private: z.boolean(),
  onboarding_completed: z.boolean(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type Profile = z.infer<typeof profileSchema>;

export const settingsUpdateSchema = z
  .object({
    theme: z.enum(["dark", "light", "system"]).optional(),
    language: z.string().trim().max(10).optional(),
    reduce_motion: z.boolean().optional(),
    email_notifications: z.boolean().optional(),
    push_notifications: z.boolean().optional(),
    marketing_emails: z.boolean().optional(),
    notification_digest: z.enum(["off", "daily", "weekly"]).optional(),
  })
  .strict();

export const settingsSchema = z.object({
  theme: z.enum(["dark", "light", "system"]),
  language: z.string(),
  reduce_motion: z.boolean(),
  email_notifications: z.boolean(),
  push_notifications: z.boolean(),
  marketing_emails: z.boolean(),
  notification_digest: z.enum(["off", "daily", "weekly"]),
});

export type Settings = z.infer<typeof settingsSchema>;

export const meResponseSchema = z.object({
  profile: profileSchema,
  settings: settingsSchema.nullable(),
  roles: z.array(z.string()),
  permissions: z.array(z.string()),
  is_staff: z.boolean(),
  mfa_verified: z.boolean(),
});

export type MeResponse = z.infer<typeof meResponseSchema>;

export const accountDeleteRequestSchema = z.object({
  action: z.literal("delete"),
  confirm: z.literal("DELETE"),
  reason: z.string().trim().max(500).optional(),
});

/* ------------------------------------------------------------------ academy */

export const courseLevelSchema = z.enum(["beginner", "intermediate", "advanced"]);
export const lessonTypeSchema = z.enum(["video", "text", "quiz", "lab"]);
export const enrollmentStatusSchema = z.enum(["active", "completed", "cancelled"]);
export const progressStatusSchema = z.enum(["not_started", "in_progress", "completed"]);

export const courseSlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2)
  .max(80)
  .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers and hyphens only");

/** One row of `public.course_catalog()`. Published courses only. */
export const courseCatalogItemSchema = z.object({
  course_id: uuidSchema,
  slug: courseSlugSchema,
  title: z.string(),
  subtitle: z.string().nullable(),
  level: courseLevelSchema,
  is_premium: z.boolean(),
  price_cents: z.number().int().nonnegative(),
  currency: z.string().length(3),
  duration_minutes: z.number().int().nullable(),
  category_name: z.string().nullable(),
  category_slug: z.string().nullable(),
  section_count: z.number().int().nonnegative(),
  lesson_count: z.number().int().nonnegative(),
  preview_count: z.number().int().nonnegative(),
  instructor_count: z.number().int().nonnegative(),
});

export type CourseCatalogItem = z.infer<typeof courseCatalogItemSchema>;

/** One row of `public.course_outline(text)`. Titles only, never lesson bodies. */
export const courseOutlineRowSchema = z.object({
  section_id: uuidSchema,
  section_title: z.string(),
  section_position: z.number().int(),
  lesson_id: uuidSchema,
  lesson_title: z.string(),
  lesson_position: z.number().int(),
  lesson_type: lessonTypeSchema,
  duration_minutes: z.number().int().nullable(),
  is_preview: z.boolean(),
  is_locked: z.boolean(),
});

export type CourseOutlineRow = z.infer<typeof courseOutlineRowSchema>;

export const enrollRequestSchema = z.object({ course_slug: courseSlugSchema }).strict();

export const lessonProgressRequestSchema = z
  .object({
    course_slug: courseSlugSchema,
    lesson_id: uuidSchema,
    status: progressStatusSchema.default("completed"),
  })
  .strict();

export type LessonProgressRequest = z.infer<typeof lessonProgressRequestSchema>;

/* ------------------------------------------------------------------ admin */

export const appRoleSchema = z.enum([
  "member",
  "premium_member",
  "instructor",
  "mentor",
  "moderator",
  "administrator",
  "super_administrator",
]);

export type AppRole = z.infer<typeof appRoleSchema>;

export const adminListUsersQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(80).optional(),
});

export const adminUserSchema = z.object({
  id: uuidSchema,
  username: z.string(),
  display_name: z.string(),
  email: z.string().nullable(),
  roles: z.array(appRoleSchema),
  created_at: z.string(),
  last_seen_at: z.string().nullable(),
  deactivated_at: z.string().nullable(),
});

export type AdminUser = z.infer<typeof adminUserSchema>;

export const roleChangeRequestSchema = z.object({
  action: z.enum(["assign_role", "revoke_role"]),
  user_id: uuidSchema,
  role: appRoleSchema,
});

export const userSuspensionRequestSchema = z.object({
  action: z.enum(["suspend", "restore"]),
  user_id: uuidSchema,
  duration_hours: z.number().int().min(1).max(8760).optional(),
  reason: z.string().trim().min(3).max(500),
});

/* ------------------------------------------------------------------ billing */

export const entitlementResponseSchema = z.object({
  is_premium: z.boolean(),
  status: z.enum(["incomplete", "trialing", "active", "past_due", "canceled", "expired", "none"]),
  plan_key: z.string().nullable(),
  plan_name: z.string().nullable(),
  current_period_end: z.string().nullable(),
  features: z.array(z.string()),
});

export type EntitlementResponse = z.infer<typeof entitlementResponseSchema>;

/* ------------------------------------------------------------------ ai */

export const aiChatRequestSchema = z.object({
  conversation_id: uuidSchema.optional(),
  message: z.string().trim().min(1).max(8000),
});

export type AiChatRequest = z.infer<typeof aiChatRequestSchema>;

export const aiChatResponseSchema = z.object({
  conversation_id: uuidSchema,
  message_id: uuidSchema,
  reply: z.string(),
  model: z.string(),
});

/* ------------------------------------------------------------------ notifications */

export const notificationBroadcastSchema = z
  .object({
    title: z.string().trim().min(1).max(140),
    body: z.string().trim().max(1000).optional(),
    audience: z.discriminatedUnion("type", [
      z.object({ type: z.literal("all") }),
      z.object({ type: z.literal("role"), role: appRoleSchema }),
      z.object({ type: z.literal("users"), user_ids: z.array(uuidSchema).min(1).max(200) }),
    ]),
  })
  .strict();
