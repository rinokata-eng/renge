-- Renge Phase 4 fix: RPC token updates were blocked by protect_profile_columns.
-- RPCs set a transaction-local flag; direct profile updates stay protected.

create or replace function public.protect_profile_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(current_setting('app.allow_protected_update', true), '') <> 'on'
     and auth.uid() is not null and public.current_user_role() is distinct from 'admin' then
    if new.role is distinct from old.role
       or new.token_balance is distinct from old.token_balance
       or new.lifetime_tokens is distinct from old.lifetime_tokens then
      raise exception 'Forbidden: protected profile columns cannot be modified';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create or replace function public.submit_report(
  p_shop_id uuid,
  p_verdict text,
  p_observed_date_type text default 'approx',
  p_observed_at date default null,
  p_comment text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_obs_date date;
  v_report_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  if p_verdict not in ('yes', 'no') then
    raise exception 'Invalid verdict';
  end if;

  if p_observed_date_type not in ('approx', 'exact') then
    raise exception 'Invalid observed_date_type';
  end if;

  if p_observed_date_type = 'exact' then
    if p_observed_at is null then
      raise exception 'observed_at is required for exact date';
    end if;
    v_obs_date := p_observed_at;
  else
    v_obs_date := current_date - 3;
  end if;

  insert into public.reports (
    shop_id, user_id, verdict, observed_at, observed_date_type, comment, report_type, status
  )
  values (
    p_shop_id, v_user_id, p_verdict, v_obs_date, p_observed_date_type,
    nullif(trim(coalesce(p_comment, '')), ''), 'normal', 'published'
  )
  returning id into v_report_id;

  insert into public.token_transactions (user_id, amount, reason, ref_type, ref_id)
  values (v_user_id, 5, 'report_submitted', 'report', v_report_id);

  perform set_config('app.allow_protected_update', 'on', true);

  update public.profiles
  set
    token_balance = token_balance + 5,
    lifetime_tokens = lifetime_tokens + 5
  where id = v_user_id;

  return jsonb_build_object(
    'report_id', v_report_id,
    'awarded_tokens', 5
  );
end;
$$;

create or replace function public.press_tashikani(p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_owner_id uuid;
  v_status text;
  v_new_count integer;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  select user_id, status into v_owner_id, v_status
  from public.requests
  where id = p_request_id
  for update;

  if v_owner_id is null or v_status = 'hidden' then
    raise exception 'Request not found';
  end if;

  if v_owner_id = v_user_id then
    raise exception 'Cannot press tashikani on your own request';
  end if;

  insert into public.request_tashikanis (request_id, user_id)
  values (p_request_id, v_user_id);

  update public.requests
  set tashikani_count = tashikani_count + 1
  where id = p_request_id
  returning tashikani_count into v_new_count;

  insert into public.token_transactions (user_id, amount, reason, ref_type, ref_id)
  values (v_user_id, 1, 'tashikani_given', 'request', p_request_id);

  perform set_config('app.allow_protected_update', 'on', true);

  update public.profiles
  set
    token_balance = token_balance + 1,
    lifetime_tokens = lifetime_tokens + 1
  where id = v_user_id;

  insert into public.token_transactions (user_id, amount, reason, ref_type, ref_id)
  values (v_owner_id, 5, 'tashikani_received', 'request', p_request_id);

  update public.profiles
  set
    token_balance = token_balance + 5,
    lifetime_tokens = lifetime_tokens + 5
  where id = v_owner_id;

  return jsonb_build_object(
    'request_id', p_request_id,
    'tashikani_count', v_new_count,
    'awarded_tokens', 1
  );
exception
  when unique_violation then
    raise exception 'Already pressed tashikani on this request';
end;
$$;

