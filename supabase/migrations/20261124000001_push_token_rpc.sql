alter table public.users
  add column if not exists push_enabled boolean not null default true;

create or replace function public.register_push_token(
  p_token text,
  p_platform text,
  p_device_id text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or p_token is null or length(trim(p_token)) = 0 then
    return;
  end if;

  delete from public.push_tokens
  where token = p_token
    and user_id <> auth.uid();

  insert into public.push_tokens (user_id, token, platform, device_id, updated_at)
  values (auth.uid(), p_token, p_platform, p_device_id, now())
  on conflict (token) do update
    set user_id = excluded.user_id,
        platform = excluded.platform,
        device_id = excluded.device_id,
        updated_at = now();
end;
$$;

create or replace function public.unregister_push_token(p_token text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or p_token is null then
    return;
  end if;

  delete from public.push_tokens
  where token = p_token
    and user_id = auth.uid();
end;
$$;

grant execute on function public.register_push_token(text, text, text) to authenticated;
grant execute on function public.unregister_push_token(text) to authenticated;
