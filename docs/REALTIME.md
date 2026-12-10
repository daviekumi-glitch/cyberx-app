# Realtime

## Published tables

`messages`, `message_receipts`, `conversations`, `notifications`, `posts`, `comments`,
`post_reactions`, `group_members`.

`messages` and `conversations` use `replica identity full` so updates carry complete rows.

## Authorization

Supabase Realtime evaluates the subscriber's RLS policies for `postgres_changes`. A client
only receives rows it could already select. No additional channel authorization is needed,
and no table outside the list above streams.

## Subscribing (web)

```ts
const channel = supabase
  .channel(`conversation:${conversationId}`)
  .on("postgres_changes", {
    event: "INSERT",
    schema: "public",
    table: "messages",
    filter: `conversation_id=eq.${conversationId}`,
  }, (payload) => append(payload.new))
  .subscribe();

return () => { void supabase.removeChannel(channel); };
```

## Subscribing (Android)

```dart
final channel = client.channel('conversation:$conversationId')
  ..onPostgresChanges(
    event: PostgresChangeEvent.insert,
    schema: 'public',
    table: 'messages',
    filter: PostgresChangeFilter(
      type: PostgresChangeFilterType.eq,
      column: 'conversation_id',
      value: conversationId,
    ),
    callback: (payload) => _append(payload.newRecord),
  );
await channel.subscribe();
```

## Presence

Presence is not implemented. When messaging ships in the UI, presence will use a channel
scoped to a conversation the user already belongs to, so it inherits the same membership
check.

## Limits

Realtime is not a queue. Anything that must not be missed (notifications, audit) is also
persisted and fetched on load.
