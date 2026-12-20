create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  type text not null,
  title text not null,
  body text not null,
  report_id uuid references public.reports(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  is_read boolean not null default false,
  created_at timestamptz not null default now(),
  constraint notifications_user_report_type_key unique (user_id, report_id, type)
);

create index if not exists idx_notifications_user_created
  on public.notifications (user_id, created_at desc);

create index if not exists idx_notifications_user_unread
  on public.notifications (user_id)
  where is_read = false;

create table if not exists public.push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  token text not null unique,
  platform text not null,
  device_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_push_tokens_user
  on public.push_tokens (user_id);

alter table public.users
  add column if not exists new_lost_report_enabled boolean not null default true;

alter table public.notifications enable row level security;
alter table public.push_tokens enable row level security;

drop policy if exists notifications_select_own on public.notifications;
create policy notifications_select_own
  on public.notifications
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists notifications_update_own on public.notifications;
create policy notifications_update_own
  on public.notifications
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists push_tokens_select_own on public.push_tokens;
create policy push_tokens_select_own
  on public.push_tokens
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists push_tokens_insert_own on public.push_tokens;
create policy push_tokens_insert_own
  on public.push_tokens
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists push_tokens_update_own on public.push_tokens;
create policy push_tokens_update_own
  on public.push_tokens
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists push_tokens_delete_own on public.push_tokens;
create policy push_tokens_delete_own
  on public.push_tokens
  for delete
  to authenticated
  using (auth.uid() = user_id);

grant select, update on public.notifications to authenticated;
grant select, insert, update, delete on public.push_tokens to authenticated;

create or replace function public.notify_new_lost_report()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.type is distinct from 'lost' then
    return new;
  end if;

  insert into public.notifications (user_id, type, title, body, report_id, data)
  select
    u.id,
    'new_lost_report',
    'Laporan barang hilang baru',
    coalesce(new.title, 'Barang') || ' dilaporkan hilang di ' ||
      coalesce(new.location_name, 'area kampus') ||
      '. Buka laporan untuk melihat detail dan ciri barangnya.',
    new.id,
    jsonb_build_object('reportId', new.id)
  from public.users u
  where u.id <> new.author_id
    and coalesce(u.new_lost_report_enabled, true) = true
  on conflict (user_id, report_id, type) do nothing;

  return new;
end;
$$;

drop trigger if exists trg_notify_new_lost_report on public.reports;
create trigger trg_notify_new_lost_report
  after insert on public.reports
  for each row
  execute function public.notify_new_lost_report();

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'notifications'
  ) then
    execute 'alter publication supabase_realtime add table public.notifications';
  end if;
end;
$$;
