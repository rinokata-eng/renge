create table if not exists public.theme_tashikanis (
  theme_id uuid not null references public.themes(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (theme_id, user_id)
);
alter table public.theme_tashikanis enable row level security;
create policy "theme_tashikanis_select_all" on public.theme_tashikanis for select using (true);
grant select on public.theme_tashikanis to anon, authenticated;
grant all on public.theme_tashikanis to service_role;

create or replace function public.press_theme_tashikani(p_theme_id uuid)
returns integer language plpgsql security definer set search_path = public as $$
declare v_count integer;
begin
  if auth.uid() is null then raise exception 'login required'; end if;
  insert into public.theme_tashikanis (theme_id, user_id) values (p_theme_id, auth.uid())
  on conflict do nothing;
  select count(*) into v_count from public.theme_tashikanis where theme_id = p_theme_id;
  return v_count;
end; $$;
revoke all on function public.press_theme_tashikani(uuid) from public;
grant execute on function public.press_theme_tashikani(uuid) to authenticated;
