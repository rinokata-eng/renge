-- Renge Phase 7: own delete, mikke card RPC, audit logs
create policy "reports_delete_own" on public.reports
  for delete using (user_id = auth.uid());
create policy "requests_delete_own" on public.requests
  for delete using (user_id = auth.uid());

create or replace function public.get_mikke_card(p_user_id uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_profile record;
  v_report_count integer := 0;
  v_request_count integer := 0;
  v_tashikani_received integer := 0;
begin
  select id, display_name, created_at into v_profile from public.profiles where id = p_user_id;
  if v_profile.id is null then return null; end if;
  select count(*) into v_report_count from public.reports
    where user_id = p_user_id and status = 'published';
  select count(*), coalesce(sum(tashikani_count), 0)
    into v_request_count, v_tashikani_received
    from public.requests where user_id = p_user_id and status != 'hidden';
  return jsonb_build_object(
    'id', v_profile.id, 'display_name', v_profile.display_name,
    'joined_at', v_profile.created_at, 'report_count', v_report_count,
    'request_count', v_request_count, 'tashikani_received', v_tashikani_received
  );
end;
$$;
grant execute on function public.get_mikke_card(uuid) to anon, authenticated;

create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_type text not null check (actor_type in ('human', 'ai_muse')),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target_type text not null check (target_type in ('theme', 'shop', 'report', 'request', 'profile')),
  target_id uuid not null,
  reason text,
  created_at timestamptz not null default now()
);
alter table public.admin_audit_logs enable row level security;
create policy "audit_logs_select_admin" on public.admin_audit_logs
  for select using (public.current_user_role() in ('staff', 'admin'));
create policy "audit_logs_insert_admin" on public.admin_audit_logs
  for insert with check (public.current_user_role() in ('staff', 'admin'));
grant select, insert on public.admin_audit_logs to authenticated;
grant all on public.admin_audit_logs to service_role;
