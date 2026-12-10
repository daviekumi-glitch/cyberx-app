-- CyberX foundation: extensions and shared enum types.
-- Authoritative migrations live in cyberx-app. cyberx-admin consumes the same project.

create schema if not exists extensions;
grant usage on schema extensions to anon, authenticated, service_role;

create extension if not exists "pgcrypto" with schema extensions;
create extension if not exists "citext" with schema extensions;
create extension if not exists "vector" with schema extensions;

create schema if not exists app_private;
revoke all on schema app_private from public;

-- ---------------------------------------------------------------- enums
create type public.app_role as enum (
  'member', 'premium_member', 'instructor', 'mentor',
  'moderator', 'administrator', 'super_administrator'
);

create type public.skill_level as enum ('beginner', 'intermediate', 'advanced', 'expert');

create type public.course_level as enum ('beginner', 'intermediate', 'advanced');

create type public.content_status as enum ('draft', 'published', 'archived');

create type public.lesson_type as enum ('video', 'text', 'quiz', 'lab');

create type public.enrollment_status as enum ('active', 'completed', 'cancelled');

create type public.progress_status as enum ('not_started', 'in_progress', 'completed');

create type public.post_visibility as enum ('public', 'followers', 'group', 'private');

create type public.post_status as enum ('published', 'hidden', 'removed');

create type public.reaction_type as enum ('like', 'insightful', 'fire');

create type public.group_visibility as enum ('public', 'private', 'secret');

create type public.group_member_role as enum ('owner', 'moderator', 'member');

create type public.group_member_status as enum ('active', 'pending', 'banned');

create type public.channel_kind as enum ('text', 'announcement');

create type public.conversation_kind as enum ('direct', 'group');

create type public.message_type as enum ('text', 'image', 'file', 'system');

create type public.resource_type as enum ('article', 'tool', 'cheatsheet', 'writeup', 'course');

create type public.submission_status as enum ('pending', 'approved', 'rejected');

create type public.difficulty as enum ('easy', 'medium', 'hard', 'insane');

create type public.lab_attempt_status as enum ('in_progress', 'passed', 'failed', 'abandoned');

create type public.competition_status as enum ('draft', 'scheduled', 'live', 'ended', 'cancelled');

create type public.report_target as enum ('post', 'comment', 'user', 'message', 'resource', 'group');

create type public.report_status as enum ('open', 'reviewing', 'resolved', 'dismissed');

create type public.moderation_action_type as enum (
  'warn', 'mute', 'ban', 'unban', 'remove_content', 'restore_content', 'dismiss'
);

create type public.notification_type as enum (
  'system', 'account', 'course', 'community', 'message', 'moderation', 'billing', 'security'
);

create type public.subscription_status as enum (
  'incomplete', 'trialing', 'active', 'past_due', 'canceled', 'expired'
);

create type public.billing_interval as enum ('month', 'year');

create type public.payment_provider as enum ('stripe', 'manual');

create type public.payment_status as enum ('pending', 'succeeded', 'failed', 'refunded');

create type public.ai_role as enum ('user', 'assistant', 'system', 'tool');

create type public.knowledge_status as enum ('draft', 'processing', 'ready', 'failed');
