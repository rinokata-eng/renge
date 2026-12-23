alter table public.shops add column if not exists lat double precision, add column if not exists lng double precision;
create table if not exists public.shop_offtopic_reports (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null check (reason in ('no_menu', 'closed', 'other')),
  created_at timestamptz not null default now(),
  unique (shop_id, user_id)
);
alter table public.shop_offtopic_reports enable row level security;
create policy "offtopic_select_staff" on public.shop_offtopic_reports
  for select using (public.current_user_role() in ('staff', 'admin'));
grant select on public.shop_offtopic_reports to authenticated;
grant all on public.shop_offtopic_reports to service_role;
create or replace function public.submit_offtopic_report(p_shop_id uuid, p_reason text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_user_id uuid := auth.uid(); v_count integer; v_status text;
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  if p_reason not in ('no_menu', 'closed', 'other') then raise exception 'Invalid reason'; end if;
  select status into v_status from public.shops where id = p_shop_id for update;
  if v_status is null then raise exception 'Shop not found'; end if;
  insert into public.shop_offtopic_reports (shop_id, user_id, reason) values (p_shop_id, v_user_id, p_reason);
  select count(*) into v_count from public.shop_offtopic_reports where shop_id = p_shop_id;
  if v_count >= 3 and v_status = 'published' then
    update public.shops set status = 'pending', updated_at = now() where id = p_shop_id;
    v_status := 'pending';
  end if;
  return jsonb_build_object('offtopic_count', v_count, 'shop_status', v_status);
exception when unique_violation then raise exception 'Already reported this shop';
end;
$$;
grant execute on function public.submit_offtopic_report(uuid, text) to authenticated;
update public.shops set lat=34.69631671,lng=135.48776361 where name='担担専門店 ENISHI 大阪本店';
update public.shops set lat=34.68140005,lng=135.49447073 where name='龍苑';
update public.shops set lat=34.687442,lng=135.50602594 where name='担々麺 渾ひ /Pêle-mêle';
update public.shops set lat=34.6877602,lng=135.5037625 where name='中国酒菜 凛';
update public.shops set lat=34.68811469,lng=135.50570987 where name='恒徳居';
update public.shops set lat=34.69170499,lng=135.50142221 where name='梅梅 大阪淀屋橋ステーションワン店';
update public.shops set lat=34.68525878,lng=135.51574097 where name='中華居酒家 AJITO';
update public.shops set lat=34.67406176,lng=135.50084511 where name='da pai dang 105 心斎橋店';
update public.shops set lat=34.71111254,lng=135.50509919 where name='一品香';
