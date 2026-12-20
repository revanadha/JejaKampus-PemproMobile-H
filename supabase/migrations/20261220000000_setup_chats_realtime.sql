-- Setup indexes, RLS policies, and Realtime publication for public.chats and public.messages

create index if not exists idx_chats_participants_gin
  on public.chats using gin (participants);

create index if not exists idx_chats_last_message_time
  on public.chats (last_message_time desc nulls last, created_at desc);

create index if not exists idx_messages_chat_created
  on public.messages (chat_id, created_at desc);

alter table public.chats enable row level security;
alter table public.messages enable row level security;

drop policy if exists chats_select_participant on public.chats;
create policy chats_select_participant
  on public.chats
  for select
  to authenticated
  using (auth.uid() = any(participants));

drop policy if exists chats_insert_participant on public.chats;
create policy chats_insert_participant
  on public.chats
  for insert
  to authenticated
  with check (auth.uid() = any(participants));

drop policy if exists chats_update_participant on public.chats;
create policy chats_update_participant
  on public.chats
  for update
  to authenticated
  using (auth.uid() = any(participants))
  with check (auth.uid() = any(participants));

drop policy if exists messages_select_participant on public.messages;
create policy messages_select_participant
  on public.messages
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.chats c
      where c.id = chat_id
        and auth.uid() = any(c.participants)
    )
  );

drop policy if exists messages_insert_participant on public.messages;
create policy messages_insert_participant
  on public.messages
  for insert
  to authenticated
  with check (
    auth.uid() = sender_id
    and exists (
      select 1
      from public.chats c
      where c.id = chat_id
        and auth.uid() = any(c.participants)
    )
  );

grant select, insert, update on public.chats to authenticated;
grant select, insert on public.messages to authenticated;

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'chats'
  ) then
    execute 'alter publication supabase_realtime add table public.chats';
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'messages'
  ) then
    execute 'alter publication supabase_realtime add table public.messages';
  end if;
end;
$$;
