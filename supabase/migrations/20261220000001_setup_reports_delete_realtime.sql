-- Setup REPLICA IDENTITY FULL, Realtime publication, DELETE RLS policy, and CASCADE FK for public.reports

alter table public.reports replica identity full;

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'reports'
  ) then
    execute 'alter publication supabase_realtime add table public.reports';
  end if;
end;
$$;

grant update, delete on public.reports to authenticated;

drop policy if exists reports_update_own on public.reports;
create policy reports_update_own
  on public.reports
  for update
  to authenticated
  using (auth.uid() = author_id)
  with check (auth.uid() = author_id);

drop policy if exists reports_delete_own on public.reports;
create policy reports_delete_own
  on public.reports
  for delete
  to authenticated
  using (auth.uid() = author_id);

do $$
declare
  fk_record record;
begin
  for fk_record in
    select
      con.conname,
      att.attname as col_name
    from pg_constraint con
    join pg_class rel on rel.oid = con.conrelid
    join pg_namespace nsp on nsp.oid = rel.relnamespace
    join pg_class frel on frel.oid = con.confrelid
    join pg_namespace fnsp on fnsp.oid = frel.relnamespace
    join pg_attribute att on att.attrelid = con.conrelid and att.attnum = any(con.conkey)
    where con.contype = 'f'
      and nsp.nspname = 'public'
      and rel.relname = 'chats'
      and fnsp.nspname = 'public'
      and frel.relname = 'reports'
      and att.attname = 'report_id'
      and con.confdeltype <> 'c'
  loop
    execute format('alter table public.chats drop constraint %I', fk_record.conname);
    execute format(
      'alter table public.chats add constraint %I foreign key (%I) references public.reports(id) on delete cascade',
      fk_record.conname,
      fk_record.col_name
    );
  end loop;
end;
$$;
