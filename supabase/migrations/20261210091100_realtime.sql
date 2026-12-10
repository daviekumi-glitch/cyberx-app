-- CyberX foundation: realtime publication.
-- Realtime respects RLS: subscribers only receive rows their policies allow.

alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.message_receipts;
alter publication supabase_realtime add table public.conversations;
alter publication supabase_realtime add table public.notifications;
alter publication supabase_realtime add table public.posts;
alter publication supabase_realtime add table public.comments;
alter publication supabase_realtime add table public.post_reactions;
alter publication supabase_realtime add table public.group_members;

alter table public.messages replica identity full;
alter table public.conversations replica identity full;
