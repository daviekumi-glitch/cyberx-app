-- CyberX foundation: row level security.
-- Every exposed table gets RLS plus explicit policies. Deny by default.

-- ---------------------------------------------------------------- extra helpers
create or replace function public.can_view_lesson(p_lesson uuid, p_user uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.lessons l
    join public.courses c on c.id = l.course_id
    where l.id = p_lesson
      and c.deleted_at is null
      and (
        public.has_permission('courses.manage', p_user)
        or public.is_course_instructor(l.course_id, p_user)
        or (c.status = 'published' and l.is_preview)
        or (c.status = 'published' and public.is_enrolled(l.course_id, p_user))
      )
  );
$$;

create or replace function public.is_group_admin(p_group uuid, p_user uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.group_members m
    where m.group_id = p_group
      and m.user_id = p_user
      and m.status = 'active'
      and m.member_role in ('owner', 'moderator')
  );
$$;

create or replace function public.is_conversation_admin(p_conversation uuid, p_user uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.conversation_members m
    where m.conversation_id = p_conversation
      and m.user_id = p_user
      and m.member_role in ('owner', 'admin')
  );
$$;

-- ---------------------------------------------------------------- enable RLS
do $$
declare t text;
begin
  foreach t in array array[
    'profiles','roles','permissions','role_permissions','user_roles','user_settings','user_devices',
    'user_skills','user_blocks','follows',
    'course_categories','courses','course_instructors','course_sections','lessons','lesson_videos',
    'course_enrollments','lesson_progress',
    'posts','post_media','post_reactions','comments','groups','group_members','group_channels',
    'conversations','conversation_members','messages','message_attachments','message_receipts',
    'resources','resource_categories','resource_submissions','resource_reviews','labs','lab_attempts',
    'competitions','challenges','challenge_submissions',
    'notifications','notification_preferences','reports','moderation_actions','audit_logs',
    'feature_flags','system_settings',
    'plans','subscriptions','payment_transactions','payment_webhooks',
    'ai_conversations','ai_messages','knowledge_documents','knowledge_chunks'
  ]
  loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- ---------------------------------------------------------------- identity
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or (deleted_at is null and is_private = false) or public.has_permission('users.read'));

create policy profiles_insert on public.profiles for insert to authenticated
  with check (id = auth.uid());

create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid() or public.has_permission('users.manage'))
  with check (id = auth.uid() or public.has_permission('users.manage'));

create policy roles_select on public.roles for select to authenticated using (true);
create policy roles_write on public.roles for all to authenticated
  using (public.has_permission('roles.manage')) with check (public.has_permission('roles.manage'));

create policy permissions_select on public.permissions for select to authenticated using (true);
create policy permissions_write on public.permissions for all to authenticated
  using (public.has_permission('roles.manage')) with check (public.has_permission('roles.manage'));

create policy role_permissions_select on public.role_permissions for select to authenticated using (true);
create policy role_permissions_write on public.role_permissions for all to authenticated
  using (public.has_permission('roles.manage')) with check (public.has_permission('roles.manage'));

create policy user_roles_select on public.user_roles for select to authenticated
  using (user_id = auth.uid() or public.has_permission('roles.read'));
create policy user_roles_write on public.user_roles for all to authenticated
  using (public.has_permission('roles.manage')) with check (public.has_permission('roles.manage'));

create policy user_settings_own on public.user_settings for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy user_devices_select on public.user_devices for select to authenticated
  using (user_id = auth.uid() or public.has_permission('users.read'));
create policy user_devices_write on public.user_devices for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy user_skills_select on public.user_skills for select to authenticated
  using (user_id = auth.uid() or public.is_profile_public(user_id) or public.has_permission('users.read'));
create policy user_skills_write on public.user_skills for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy user_blocks_select on public.user_blocks for select to authenticated
  using (blocker_id = auth.uid() or public.has_permission('users.read'));
create policy user_blocks_write on public.user_blocks for all to authenticated
  using (blocker_id = auth.uid()) with check (blocker_id = auth.uid());

create policy follows_select on public.follows for select to authenticated using (true);
create policy follows_insert on public.follows for insert to authenticated
  with check (follower_id = auth.uid() and not public.is_blocked_between(follower_id, following_id));
create policy follows_delete on public.follows for delete to authenticated using (follower_id = auth.uid());

-- ---------------------------------------------------------------- academy
create policy course_categories_select on public.course_categories for select to anon, authenticated using (true);
create policy course_categories_write on public.course_categories for all to authenticated
  using (public.has_permission('courses.manage')) with check (public.has_permission('courses.manage'));

create policy courses_select on public.courses for select to anon, authenticated
  using (
    (status = 'published' and deleted_at is null)
    or public.is_course_instructor(id)
    or public.has_permission('courses.manage')
  );
create policy courses_write on public.courses for all to authenticated
  using (public.has_permission('courses.manage')) with check (public.has_permission('courses.manage'));

create policy course_instructors_select on public.course_instructors for select to anon, authenticated using (true);
create policy course_instructors_write on public.course_instructors for all to authenticated
  using (public.has_permission('courses.manage')) with check (public.has_permission('courses.manage'));

create policy course_sections_select on public.course_sections for select to anon, authenticated
  using (public.has_permission('courses.manage') or public.is_course_instructor(course_id) or exists (
    select 1 from public.courses c where c.id = course_id and c.status = 'published' and c.deleted_at is null
  ));
create policy course_sections_write on public.course_sections for all to authenticated
  using (public.has_permission('courses.manage')) with check (public.has_permission('courses.manage'));

create policy lessons_select on public.lessons for select to anon, authenticated
  using (public.can_view_lesson(id));
create policy lessons_write on public.lessons for all to authenticated
  using (public.has_permission('courses.manage')) with check (public.has_permission('courses.manage'));

create policy lesson_videos_select on public.lesson_videos for select to anon, authenticated
  using (public.can_view_lesson(lesson_id));
create policy lesson_videos_write on public.lesson_videos for all to authenticated
  using (public.has_permission('courses.manage')) with check (public.has_permission('courses.manage'));

create policy course_enrollments_select on public.course_enrollments for select to authenticated
  using (user_id = auth.uid() or public.is_course_instructor(course_id) or public.has_permission('courses.manage'));
create policy course_enrollments_insert on public.course_enrollments for insert to authenticated
  with check (user_id = auth.uid());
create policy course_enrollments_update on public.course_enrollments for update to authenticated
  using (user_id = auth.uid() or public.has_permission('courses.manage'))
  with check (user_id = auth.uid() or public.has_permission('courses.manage'));
create policy course_enrollments_delete on public.course_enrollments for delete to authenticated
  using (user_id = auth.uid() or public.has_permission('courses.manage'));

create policy lesson_progress_select on public.lesson_progress for select to authenticated
  using (user_id = auth.uid() or public.has_permission('courses.manage') or exists (
    select 1 from public.lessons l
    where l.id = lesson_id and public.is_course_instructor(l.course_id)
  ));
create policy lesson_progress_write on public.lesson_progress for all to authenticated
  using (user_id = auth.uid() or public.has_permission('courses.manage'))
  with check (user_id = auth.uid() or public.has_permission('courses.manage'));

-- ---------------------------------------------------------------- community
create policy groups_select on public.groups for select to anon, authenticated
  using (public.can_view_group(id));
create policy groups_insert on public.groups for insert to authenticated
  with check (owner_id = auth.uid());
create policy groups_update on public.groups for update to authenticated
  using (owner_id = auth.uid() or public.is_group_admin(id) or public.has_permission('groups.moderate'))
  with check (owner_id = auth.uid() or public.is_group_admin(id) or public.has_permission('groups.moderate'));
create policy groups_delete on public.groups for delete to authenticated
  using (owner_id = auth.uid() or public.has_permission('groups.moderate'));

create policy group_members_select on public.group_members for select to authenticated
  using (user_id = auth.uid() or public.can_view_group(group_id));
create policy group_members_insert on public.group_members for insert to authenticated
  with check (
    (user_id = auth.uid() and member_role = 'member')
    or public.is_group_admin(group_id)
    or public.has_permission('groups.moderate')
  );
create policy group_members_update on public.group_members for update to authenticated
  using (public.is_group_admin(group_id) or public.has_permission('groups.moderate'))
  with check (public.is_group_admin(group_id) or public.has_permission('groups.moderate'));
create policy group_members_delete on public.group_members for delete to authenticated
  using (user_id = auth.uid() or public.is_group_admin(group_id) or public.has_permission('groups.moderate'));

create policy group_channels_select on public.group_channels for select to authenticated
  using (public.can_view_group(group_id));
create policy group_channels_write on public.group_channels for all to authenticated
  using (public.is_group_admin(group_id) or public.has_permission('groups.moderate'))
  with check (public.is_group_admin(group_id) or public.has_permission('groups.moderate'));

create policy posts_select on public.posts for select to authenticated
  using (public.can_view_post(id));
create policy posts_insert on public.posts for insert to authenticated
  with check (
    author_id = auth.uid()
    and (group_id is null or public.is_group_member(group_id))
  );
create policy posts_update on public.posts for update to authenticated
  using (author_id = auth.uid() or public.has_permission('content.moderate'))
  with check (author_id = auth.uid() or public.has_permission('content.moderate'));
create policy posts_delete on public.posts for delete to authenticated
  using (author_id = auth.uid() or public.has_permission('content.moderate'));

create policy post_media_select on public.post_media for select to authenticated
  using (public.can_view_post(post_id));
create policy post_media_write on public.post_media for all to authenticated
  using (exists (select 1 from public.posts p where p.id = post_id and p.author_id = auth.uid())
         or public.has_permission('content.moderate'))
  with check (exists (select 1 from public.posts p where p.id = post_id and p.author_id = auth.uid())
         or public.has_permission('content.moderate'));

create policy post_reactions_select on public.post_reactions for select to authenticated
  using (public.can_view_post(post_id));
create policy post_reactions_insert on public.post_reactions for insert to authenticated
  with check (user_id = auth.uid() and public.can_view_post(post_id));
create policy post_reactions_update on public.post_reactions for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy post_reactions_delete on public.post_reactions for delete to authenticated
  using (user_id = auth.uid());

create policy comments_select on public.comments for select to authenticated
  using (status = 'published' and public.can_view_post(post_id));
create policy comments_insert on public.comments for insert to authenticated
  with check (author_id = auth.uid() and public.can_view_post(post_id));
create policy comments_update on public.comments for update to authenticated
  using (author_id = auth.uid() or public.has_permission('content.moderate'))
  with check (author_id = auth.uid() or public.has_permission('content.moderate'));
create policy comments_delete on public.comments for delete to authenticated
  using (author_id = auth.uid() or public.has_permission('content.moderate'));

-- ---------------------------------------------------------------- messaging
create policy conversations_select on public.conversations for select to authenticated
  using (public.is_conversation_member(id));
create policy conversations_insert on public.conversations for insert to authenticated
  with check (created_by = auth.uid() and (group_id is null or public.is_group_member(group_id)));
create policy conversations_update on public.conversations for update to authenticated
  using (public.is_conversation_admin(id) or public.has_permission('messages.moderate'))
  with check (public.is_conversation_admin(id) or public.has_permission('messages.moderate'));

create policy conversation_members_select on public.conversation_members for select to authenticated
  using (user_id = auth.uid() or public.is_conversation_member(conversation_id));
create policy conversation_members_insert on public.conversation_members for insert to authenticated
  with check (
    (user_id = auth.uid() and exists (
      select 1 from public.conversations c where c.id = conversation_id and c.created_by = auth.uid()
    ))
    or public.is_conversation_admin(conversation_id)
  );
create policy conversation_members_delete on public.conversation_members for delete to authenticated
  using (user_id = auth.uid() or public.is_conversation_admin(conversation_id));

create policy messages_select on public.messages for select to authenticated
  using (public.is_conversation_member(conversation_id));
create policy messages_insert on public.messages for insert to authenticated
  with check (sender_id = auth.uid() and public.is_conversation_member(conversation_id));
create policy messages_update on public.messages for update to authenticated
  using (sender_id = auth.uid()) with check (sender_id = auth.uid());
create policy messages_delete on public.messages for delete to authenticated
  using (sender_id = auth.uid() or public.has_permission('messages.moderate'));

create policy message_attachments_select on public.message_attachments for select to authenticated
  using (exists (select 1 from public.messages m where m.id = message_id
                 and public.is_conversation_member(m.conversation_id)));
create policy message_attachments_write on public.message_attachments for all to authenticated
  using (exists (select 1 from public.messages m where m.id = message_id and m.sender_id = auth.uid()))
  with check (exists (select 1 from public.messages m where m.id = message_id and m.sender_id = auth.uid()));

create policy message_receipts_select on public.message_receipts for select to authenticated
  using (user_id = auth.uid() or exists (
    select 1 from public.messages m where m.id = message_id and m.sender_id = auth.uid()
  ));
create policy message_receipts_write on public.message_receipts for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------------------------------------------------------------- resources and labs
create policy resource_categories_select on public.resource_categories for select to anon, authenticated using (true);
create policy resource_categories_write on public.resource_categories for all to authenticated
  using (public.has_permission('resources.manage')) with check (public.has_permission('resources.manage'));

create policy resources_select on public.resources for select to anon, authenticated
  using (
    (status = 'published' and deleted_at is null)
    or author_id = auth.uid()
    or public.has_permission('resources.manage')
  );
create policy resources_write on public.resources for all to authenticated
  using (public.has_permission('resources.manage')) with check (public.has_permission('resources.manage'));

create policy resource_submissions_select on public.resource_submissions for select to authenticated
  using (submitted_by = auth.uid() or public.has_permission('resources.moderate'));
create policy resource_submissions_insert on public.resource_submissions for insert to authenticated
  with check (submitted_by = auth.uid() and status = 'pending');
create policy resource_submissions_update on public.resource_submissions for update to authenticated
  using ((submitted_by = auth.uid() and status = 'pending') or public.has_permission('resources.moderate'))
  with check ((submitted_by = auth.uid() and status = 'pending') or public.has_permission('resources.moderate'));

create policy resource_reviews_select on public.resource_reviews for select to authenticated
  using (exists (select 1 from public.resources r where r.id = resource_id and r.status = 'published'));
create policy resource_reviews_write on public.resource_reviews for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy labs_select on public.labs for select to authenticated
  using ((status = 'published' and deleted_at is null) or public.has_permission('labs.manage'));
create policy labs_write on public.labs for all to authenticated
  using (public.has_permission('labs.manage')) with check (public.has_permission('labs.manage'));

create policy lab_attempts_select on public.lab_attempts for select to authenticated
  using (user_id = auth.uid() or public.has_permission('labs.manage'));

create policy competitions_select on public.competitions for select to anon, authenticated
  using (status in ('scheduled', 'live', 'ended') or public.has_permission('labs.manage'));
create policy competitions_write on public.competitions for all to authenticated
  using (public.has_permission('labs.manage')) with check (public.has_permission('labs.manage'));

create policy challenges_select on public.challenges for select to authenticated
  using (
    public.has_permission('labs.manage')
    or (status = 'published' and (competition_id is null or exists (
      select 1 from public.competitions c where c.id = competition_id and c.status in ('live', 'ended')
    )))
  );
create policy challenges_write on public.challenges for all to authenticated
  using (public.has_permission('labs.manage')) with check (public.has_permission('labs.manage'));

create policy challenge_submissions_select on public.challenge_submissions for select to authenticated
  using (user_id = auth.uid() or public.has_permission('labs.manage'));

-- ---------------------------------------------------------------- platform ops
create policy notifications_select on public.notifications for select to authenticated
  using (user_id = auth.uid());
create policy notifications_update on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy notification_preferences_own on public.notification_preferences for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy reports_select on public.reports for select to authenticated
  using (reporter_id = auth.uid() or public.has_permission('moderation.read'));
create policy reports_insert on public.reports for insert to authenticated
  with check (reporter_id = auth.uid());
create policy reports_update on public.reports for update to authenticated
  using (public.has_permission('moderation.act')) with check (public.has_permission('moderation.act'));

create policy moderation_actions_select on public.moderation_actions for select to authenticated
  using (public.has_permission('moderation.read'));

create policy audit_logs_select on public.audit_logs for select to authenticated
  using (public.has_permission('audit.read'));

create policy feature_flags_select on public.feature_flags for select to anon, authenticated using (true);
create policy feature_flags_write on public.feature_flags for all to authenticated
  using (public.has_permission('settings.manage')) with check (public.has_permission('settings.manage'));

create policy system_settings_select on public.system_settings for select to anon, authenticated
  using (is_public or public.has_permission('settings.manage'));
create policy system_settings_write on public.system_settings for all to authenticated
  using (public.has_permission('settings.manage')) with check (public.has_permission('settings.manage'));

-- ---------------------------------------------------------------- billing
create policy plans_select on public.plans for select to anon, authenticated using (is_active);
create policy plans_write on public.plans for all to authenticated
  using (public.has_permission('billing.manage')) with check (public.has_permission('billing.manage'));

create policy subscriptions_select on public.subscriptions for select to authenticated
  using (user_id = auth.uid() or public.has_permission('billing.read'));

create policy payment_transactions_select on public.payment_transactions for select to authenticated
  using (user_id = auth.uid() or public.has_permission('billing.read'));

create policy payment_webhooks_select on public.payment_webhooks for select to authenticated
  using (public.has_permission('billing.read'));

-- ---------------------------------------------------------------- ai
create policy ai_conversations_own on public.ai_conversations for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy ai_messages_select on public.ai_messages for select to authenticated
  using (exists (select 1 from public.ai_conversations c where c.id = conversation_id and c.user_id = auth.uid()));
create policy ai_messages_insert on public.ai_messages for insert to authenticated
  with check (
    role = 'user'
    and exists (select 1 from public.ai_conversations c where c.id = conversation_id and c.user_id = auth.uid())
  );

create policy knowledge_documents_select on public.knowledge_documents for select to authenticated
  using (public.has_permission('knowledge.read'));
create policy knowledge_documents_write on public.knowledge_documents for all to authenticated
  using (public.has_permission('knowledge.manage')) with check (public.has_permission('knowledge.manage'));

create policy knowledge_chunks_select on public.knowledge_chunks for select to authenticated
  using (public.has_permission('knowledge.read'));
create policy knowledge_chunks_write on public.knowledge_chunks for all to authenticated
  using (public.has_permission('knowledge.manage')) with check (public.has_permission('knowledge.manage'));

-- ---------------------------------------------------------------- column protection
-- Secret material never leaves the server: hide embeddings from clients and keep
-- lab/challenge flags in app_private where client roles have no privileges at all.
revoke select (embedding) on public.knowledge_chunks from anon, authenticated;
revoke insert, update on public.lab_attempts from anon, authenticated;
revoke insert, update, delete on public.challenge_submissions from anon, authenticated;
revoke insert, update, delete on public.subscriptions from anon, authenticated;
revoke insert, update, delete on public.payment_transactions from anon, authenticated;
revoke insert, update, delete on public.payment_webhooks from anon, authenticated;
revoke insert, update, delete on public.audit_logs from anon, authenticated;
revoke insert, update, delete on public.moderation_actions from anon, authenticated;
revoke insert on public.notifications from anon, authenticated;
revoke insert on public.user_roles from anon, authenticated;
revoke update, delete on public.user_roles from anon, authenticated;
revoke all on public.knowledge_chunks from anon, authenticated;
grant select (id, document_id, chunk_index, content, token_count, created_at)
  on public.knowledge_chunks to authenticated;
