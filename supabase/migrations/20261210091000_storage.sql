-- CyberX foundation: storage buckets and object policies.
-- Path convention: <bucket>/<owner-or-entity-uuid>/<file>

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 5242880, array['image/png','image/jpeg','image/webp']),
  ('community-media', 'community-media', false, 26214400, array['image/png','image/jpeg','image/webp','image/gif','video/mp4','application/pdf']),
  ('course-thumbnails', 'course-thumbnails', true, 5242880, array['image/png','image/jpeg','image/webp']),
  ('course-attachments', 'course-attachments', false, 52428800, array['application/pdf','application/zip','text/markdown','text/plain']),
  ('message-attachments', 'message-attachments', false, 26214400, array['image/png','image/jpeg','image/webp','application/pdf','text/plain']),
  ('resources', 'resources', false, 52428800, array['application/pdf','application/zip','text/markdown','text/plain'])
on conflict (id) do nothing;

-- Avatars: world readable, only the owner can write inside their own folder.
create policy avatars_public_read on storage.objects for select to anon, authenticated
  using (bucket_id = 'avatars');
create policy avatars_owner_write on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy avatars_owner_update on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and owner = auth.uid())
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy avatars_owner_delete on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and owner = auth.uid());

-- Community media: readable only when the referencing post is visible.
create policy community_media_read on storage.objects for select to authenticated
  using (
    bucket_id = 'community-media'
    and exists (
      select 1 from public.post_media pm
      where pm.storage_path = storage.objects.name and public.can_view_post(pm.post_id)
    )
  );
create policy community_media_write on storage.objects for insert to authenticated
  with check (bucket_id = 'community-media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy community_media_delete on storage.objects for delete to authenticated
  using (bucket_id = 'community-media' and owner = auth.uid());

-- Course thumbnails: public catalogue assets, staff managed.
create policy course_thumbnails_read on storage.objects for select to anon, authenticated
  using (bucket_id = 'course-thumbnails');
create policy course_thumbnails_write on storage.objects for insert to authenticated
  with check (bucket_id = 'course-thumbnails' and public.has_permission('courses.manage'));
create policy course_thumbnails_update on storage.objects for update to authenticated
  using (bucket_id = 'course-thumbnails' and public.has_permission('courses.manage'))
  with check (bucket_id = 'course-thumbnails' and public.has_permission('courses.manage'));
create policy course_thumbnails_delete on storage.objects for delete to authenticated
  using (bucket_id = 'course-thumbnails' and public.has_permission('courses.manage'));

-- Course attachments: enrolled students, instructors and staff only.
create policy course_attachments_read on storage.objects for select to authenticated
  using (
    bucket_id = 'course-attachments'
    and (
      public.has_permission('courses.manage')
      or public.is_enrolled(((storage.foldername(name))[1])::uuid)
      or public.is_course_instructor(((storage.foldername(name))[1])::uuid)
    )
  );
create policy course_attachments_write on storage.objects for insert to authenticated
  with check (bucket_id = 'course-attachments' and public.has_permission('courses.manage'));

-- Message attachments: participants of the referencing conversation only.
create policy message_attachments_read on storage.objects for select to authenticated
  using (
    bucket_id = 'message-attachments'
    and exists (
      select 1 from public.message_attachments ma
      join public.messages m on m.id = ma.message_id
      where ma.storage_path = storage.objects.name
        and public.is_conversation_member(m.conversation_id)
    )
  );
create policy message_attachments_write on storage.objects for insert to authenticated
  with check (bucket_id = 'message-attachments' and (storage.foldername(name))[1] = auth.uid()::text);

-- Learning resources: published resources only.
create policy resources_read on storage.objects for select to authenticated
  using (
    bucket_id = 'resources'
    and exists (
      select 1 from public.resources r
      where r.id::text = (storage.foldername(name))[1]
        and r.status = 'published'
        and r.deleted_at is null
    )
  );
create policy resources_write on storage.objects for insert to authenticated
  with check (bucket_id = 'resources' and public.has_permission('resources.manage'));
