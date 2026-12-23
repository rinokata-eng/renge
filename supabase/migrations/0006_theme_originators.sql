create table if not exists public.theme_originators (
  theme_id uuid not null references public.themes(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  request_id uuid references public.requests(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (theme_id, user_id)
);
alter table public.theme_originators enable row level security;
create policy "originators_select_all" on public.theme_originators for select using (true);
create policy "originators_write_admin" on public.theme_originators for all
  using (public.current_user_role() in ('staff','admin'))
  with check (public.current_user_role() in ('staff','admin'));
grant select on public.theme_originators to anon, authenticated;
grant all on public.theme_originators to service_role;
insert into public.theme_originators (theme_id, user_id)
select t.id, p.id from public.themes t, public.profiles p
where t.slug='tantanmen-slotted-spoon' and p.display_name='たかのり'
on conflict do nothing;
