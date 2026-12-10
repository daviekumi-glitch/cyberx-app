-- Rollback for the CyberX foundation migration set (20261210090000..091300).
-- Run only on a database you intend to reset; it destroys all CyberX data.
begin;

drop schema if exists app_private cascade;

drop table if exists public.ai_conversations cascade;
drop table if exists public.ai_messages cascade;
drop table if exists public.audit_logs cascade;
drop table if exists public.challenge_submissions cascade;
drop table if exists public.challenges cascade;
drop table if exists public.comments cascade;
drop table if exists public.competitions cascade;
drop table if exists public.conversation_members cascade;
drop table if exists public.conversations cascade;
drop table if exists public.course_categories cascade;
drop table if exists public.course_enrollments cascade;
drop table if exists public.course_instructors cascade;
drop table if exists public.course_sections cascade;
drop table if exists public.courses cascade;
drop table if exists public.feature_flags cascade;
drop table if exists public.follows cascade;
drop table if exists public.group_channels cascade;
drop table if exists public.group_members cascade;
drop table if exists public.groups cascade;
drop table if exists public.knowledge_chunks cascade;
drop table if exists public.knowledge_documents cascade;
drop table if exists public.lab_attempts cascade;
drop table if exists public.labs cascade;
drop table if exists public.lesson_progress cascade;
drop table if exists public.lesson_videos cascade;
drop table if exists public.lessons cascade;
drop table if exists public.message_attachments cascade;
drop table if exists public.message_receipts cascade;
drop table if exists public.messages cascade;
drop table if exists public.moderation_actions cascade;
drop table if exists public.notification_preferences cascade;
drop table if exists public.notifications cascade;
drop table if exists public.payment_transactions cascade;
drop table if exists public.payment_webhooks cascade;
drop table if exists public.permissions cascade;
drop table if exists public.plans cascade;
drop table if exists public.post_media cascade;
drop table if exists public.post_reactions cascade;
drop table if exists public.posts cascade;
drop table if exists public.profiles cascade;
drop table if exists public.reports cascade;
drop table if exists public.resource_categories cascade;
drop table if exists public.resource_reviews cascade;
drop table if exists public.resource_submissions cascade;
drop table if exists public.resources cascade;
drop table if exists public.role_permissions cascade;
drop table if exists public.roles cascade;
drop table if exists public.subscriptions cascade;
drop table if exists public.system_settings cascade;
drop table if exists public.user_blocks cascade;
drop table if exists public.user_devices cascade;
drop table if exists public.user_roles cascade;
drop table if exists public.user_settings cascade;
drop table if exists public.user_skills cascade;

drop function if exists public.match_knowledge_chunks(extensions.vector, int, float) cascade;
drop function if exists public.record_audit(uuid, text, text, text, jsonb, inet, text) cascade;
drop function if exists public.enqueue_notification(uuid, public.notification_type, text, text, jsonb) cascade;

-- can_view_group(p_group
-- uuid,
-- p_user
-- uuid)
-- can_view_lesson(p_lesson
-- uuid,
-- p_user
-- uuid)
-- can_view_post(p_post
-- uuid,
-- p_user
-- uuid)
-- current_user_id()
-- enqueue_notification(p_user
-- uuid,
-- p_type
-- notification_type,
-- p_title
-- text,
-- p_body
-- text,
-- p_data
-- jsonb)
-- has_active_subscription(p_user
-- uuid)
-- has_permission(p_permission
-- text,
-- p_user
-- uuid)
-- has_role(p_role
-- app_role,
-- p_user
-- uuid)
-- is_blocked_between(p_a
-- uuid,
-- p_b
-- uuid)
-- is_conversation_admin(p_conversation
-- uuid,
-- p_user
-- uuid)
-- is_conversation_member(p_conversation
-- uuid,
-- p_user
-- uuid)
-- is_course_instructor(p_course
-- uuid,
-- p_user
-- uuid)
-- is_enrolled(p_course
-- uuid,
-- p_user
-- uuid)
-- is_following(p_follower
-- uuid,
-- p_following
-- uuid)
-- is_group_admin(p_group
-- uuid,
-- p_user
-- uuid)
-- is_group_member(p_group
-- uuid,
-- p_user
-- uuid)
-- is_profile_public(p_user
-- uuid)
-- is_staff(p_user
-- uuid)
-- match_knowledge_chunks(p_embedding
-- extensions.vector,
-- p_match_count
-- integer,
-- p_min_similarity
-- double
-- precision)
-- prevent_audit_mutation()
-- record_audit(p_actor
-- uuid,
-- p_action
-- text,
-- p_target_type
-- text,
-- p_target_id
-- text,
-- p_metadata
-- jsonb,
-- p_ip
-- inet,
-- p_user_agent
-- text)
-- set_updated_at()

drop type if exists public.app_role, public.skill_level, public.course_level, public.content_status,
  public.lesson_type, public.enrollment_status, public.progress_status, public.post_visibility,
  public.post_status, public.reaction_type, public.group_visibility, public.group_member_role,
  public.group_member_status, public.channel_kind, public.conversation_kind, public.message_type,
  public.resource_type, public.submission_status, public.difficulty, public.lab_attempt_status,
  public.competition_status, public.report_target, public.report_status, public.moderation_action_type,
  public.notification_type, public.subscription_status, public.billing_interval,
  public.payment_provider, public.payment_status, public.ai_role, public.knowledge_status cascade;

-- storage buckets and policies created by 20261210091000_storage.sql
drop policy if exists avatars_public_read on storage.objects;
drop policy if exists avatars_owner_write on storage.objects;
drop policy if exists avatars_owner_update on storage.objects;
drop policy if exists avatars_owner_delete on storage.objects;
drop policy if exists community_media_read on storage.objects;
drop policy if exists community_media_write on storage.objects;
drop policy if exists community_media_delete on storage.objects;
drop policy if exists course_thumbnails_read on storage.objects;
drop policy if exists course_thumbnails_write on storage.objects;
drop policy if exists course_thumbnails_update on storage.objects;
drop policy if exists course_thumbnails_delete on storage.objects;
drop policy if exists course_attachments_read on storage.objects;
drop policy if exists course_attachments_write on storage.objects;
drop policy if exists message_attachments_read on storage.objects;
drop policy if exists message_attachments_write on storage.objects;
drop policy if exists resources_read on storage.objects;
drop policy if exists resources_write on storage.objects;

delete from storage.objects where bucket_id in
  ('avatars','community-media','course-thumbnails','course-attachments','message-attachments','resources');

delete from storage.buckets where id in
  ('avatars','community-media','course-thumbnails','course-attachments','message-attachments','resources');

-- Functions created by the migration set. Dropping the tables above does not
-- remove them, so the public schema is swept explicitly. Without this the
-- rollback left 19 orphaned functions (has_permission, is_enrolled, ...) behind.
do $$
declare
  fn record;
begin
  for fn in
    select p.oid::regprocedure as signature
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
  loop
    execute format('drop function if exists %s cascade', fn.signature);
  end loop;
end;
$$;

commit;
