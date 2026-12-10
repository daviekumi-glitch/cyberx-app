-- CyberX foundation: AI conversations and pgvector knowledge base.

create table public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text,
  model text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index ai_conversations_user_idx on public.ai_conversations (user_id, updated_at desc);

create table public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.ai_conversations (id) on delete cascade,
  role public.ai_role not null,
  content text not null,
  token_count int,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint ai_messages_content_length check (char_length(content) between 1 and 20000)
);

create index ai_messages_conversation_idx on public.ai_messages (conversation_id, created_at);

create table public.knowledge_documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  source text,
  category text,
  status public.knowledge_status not null default 'draft',
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.knowledge_chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.knowledge_documents (id) on delete cascade,
  chunk_index int not null,
  content text not null,
  token_count int,
  embedding extensions.vector(1536),
  created_at timestamptz not null default now(),
  unique (document_id, chunk_index)
);

create index knowledge_chunks_embedding_idx
  on public.knowledge_chunks using ivfflat (embedding extensions.vector_cosine_ops) with (lists = 100);

create trigger ai_conversations_set_updated_at before update on public.ai_conversations
  for each row execute function public.set_updated_at();
create trigger knowledge_documents_set_updated_at before update on public.knowledge_documents
  for each row execute function public.set_updated_at();

-- Similarity search used by the AI gateway. Service role only.
create or replace function public.match_knowledge_chunks(
  p_embedding extensions.vector(1536),
  p_match_count int default 5,
  p_min_similarity float default 0.7
)
returns table (id uuid, document_id uuid, content text, similarity float)
language sql
stable
security definer
set search_path = public, extensions, pg_temp
as $$
  select kc.id, kc.document_id, kc.content,
         1 - (kc.embedding <=> p_embedding) as similarity
  from public.knowledge_chunks kc
  where kc.embedding is not null
  order by kc.embedding <=> p_embedding
  limit least(greatest(p_match_count, 1), 50);
$$;

revoke all on function public.match_knowledge_chunks(extensions.vector, int, float) from public, anon, authenticated;
