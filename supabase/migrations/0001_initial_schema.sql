-- ============================================================================
-- Renge Initial Schema (0001_initial_schema.sql)
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- Helper: 店舗名正規化（重複チェック用）
-- ----------------------------------------------------------------------------
create or replace function public.normalize_shop_name(input_text text)
returns text
language sql
immutable
as $$
  select lower(
    regexp_replace(
      coalesce(input_text, ''),
      '[\s ・\-‐−ー_／/()（）「」『』.,。、!！?？]+',
      '',
      'g'
    )
  );
$$;

-- ----------------------------------------------------------------------------
-- 1. profiles（会員情報・パスワード列は作らない）
-- ----------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'ミッケ',
  role text not null default 'member' check (role in ('member', 'staff', 'admin')),
  token_balance integer not null default 0,
  lifetime_tokens integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 公開表示用の安全なView（ミッケ名のみ公開）
create or replace view public.public_profiles as
select
  id,
  display_name,
  created_at
from public.profiles;

-- ----------------------------------------------------------------------------
-- 2. user_internal_scores（完全非公開：信頼スコア）
-- ----------------------------------------------------------------------------
create table public.user_internal_scores (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  trust_score numeric(6,4) not null default 1.0000 check (trust_score between 0.2000 and 2.0000),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 3. themes（テーママスタ）
-- ----------------------------------------------------------------------------
create table public.themes (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  target_subject text not null,
  target_item text not null,
  description text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 4. shops（店舗）
-- ----------------------------------------------------------------------------
create table public.shops (
  id uuid primary key default gen_random_uuid(),
  theme_id uuid not null references public.themes(id) on delete restrict,
  name text not null,
  normalized_name text generated always as (public.normalize_shop_name(name)) stored,
  area text not null,
  address text not null,
  google_maps_url text,
  google_place_id text,
  status text not null default 'published' check (status in ('pending', 'published', 'hidden')),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_shops_theme_status on public.shops(theme_id, status);
create index idx_shops_normalized_name on public.shops(theme_id, normalized_name);
create unique index idx_shops_theme_place_id
  on public.shops(theme_id, google_place_id)
  where google_place_id is not null;

-- ----------------------------------------------------------------------------
-- 5. reports（ミッケの報告：写真なし・固定様式＋任意テキスト）
-- ----------------------------------------------------------------------------
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  verdict text not null check (verdict in ('yes', 'no')),
  observed_at date not null default current_date,
  observed_date_type text not null default 'approx' check (observed_date_type in ('approx', 'exact')),
  comment text,
  report_type text not null default 'normal' check (report_type in ('normal', 'coop')),
  status text not null default 'published' check (status in ('pending', 'published', 'hidden')),
  created_at timestamptz not null default now()
);

create index idx_reports_shop_status on public.reports(shop_id, status, observed_at desc);
create index idx_reports_user on public.reports(user_id, created_at desc);

-- ----------------------------------------------------------------------------
-- 6. requests（ミツケテ：データベース依頼）
-- ----------------------------------------------------------------------------
create table public.requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text,
  tashikani_count integer not null default 0,
  status text not null default 'open' check (status in ('open', 'adopted', 'hidden')),
  created_at timestamptz not null default now()
);

create index idx_requests_status on public.requests(status, tashikani_count desc, created_at desc);

-- ----------------------------------------------------------------------------
-- 7. request_tashikanis（たしかに押下履歴：1依頼につき1人1回）
-- ----------------------------------------------------------------------------
create table public.request_tashikanis (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (request_id, user_id)
);

-- ----------------------------------------------------------------------------
-- 8. token_transactions（トークン履歴：理由付き・実整数で管理）
-- ----------------------------------------------------------------------------
create table public.token_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount integer not null,
  reason text not null check (reason in (
    'signup_bonus',
    'report_submitted',
    'tashikani_given',
    'tashikani_received',
    'admin_adjustment'
  )),
  ref_type text check (ref_type in ('report', 'request')),
  ref_id uuid,
  created_at timestamptz not null default now()
);

create index idx_token_tx_user on public.token_transactions(user_id, created_at desc);

-- ----------------------------------------------------------------------------
-- 9. shop_verdict_cache（独自ロジック集計結果：信頼スコア自体は公開しない）
-- ----------------------------------------------------------------------------
create table public.shop_verdict_cache (
  shop_id uuid primary key references public.shops(id) on delete cascade,
  yes_pct integer,
  no_pct integer,
  report_count integer not null default 0,
  last_confirmed_at date,
  is_stale boolean not null default false,
  display_status text not null default 'unverified'
    check (display_status in ('yes', 'no', 'mixed', 'unverified', 'stale')),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- Helper: 現在のユーザーのロール判定（RLS・管理用）
-- ----------------------------------------------------------------------------
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- ----------------------------------------------------------------------------
-- Trigger: 新規ユーザー作成時に profiles / internal_score / 登録特典(+50) を作成
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_display_name text;
begin
  v_display_name := coalesce(
    nullif(trim(new.raw_user_meta_data->>'display_name'), ''),
    'ミッケ'
  );

  insert into public.profiles (id, display_name, role, token_balance, lifetime_tokens)
  values (new.id, v_display_name, 'member', 50, 50)
  on conflict (id) do nothing;

  insert into public.user_internal_scores (user_id, trust_score)
  values (new.id, 1.0000)
  on conflict (user_id) do nothing;

  insert into public.token_transactions (user_id, amount, reason)
  values (new.id, 50, 'signup_bonus');

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- Trigger: 自分のプロフィール更新時に role / トークン改ざんを防止
-- ----------------------------------------------------------------------------
create or replace function public.protect_profile_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and public.current_user_role() is distinct from 'admin' then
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

drop trigger if exists trg_protect_profile_columns on public.profiles;
create trigger trg_protect_profile_columns
  before update on public.profiles
  for each row execute function public.protect_profile_columns();

-- ----------------------------------------------------------------------------
-- Internal Function: 店舗の「あり% / なし%」再計算 & 非公開信頼スコア更新
-- ----------------------------------------------------------------------------
create or replace function public.recalculate_shop_verdict(p_shop_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_yes_weight numeric := 0;
  v_no_weight numeric := 0;
  v_total_weight numeric := 0;
  v_report_count integer := 0;
  v_last_confirmed date;
  v_yes_pct integer;
  v_no_pct integer;
  v_is_stale boolean := false;
  v_display_status text := 'unverified';
  v_majority text;
begin
  select
    count(*),
    max(r.observed_at),
    coalesce(sum(
      case when r.verdict = 'yes' then
        coalesce(s.trust_score, 1.0)
        * exp(-greatest(0, (current_date - r.observed_at)) / 180.0)
      else 0 end
    ), 0),
    coalesce(sum(
      case when r.verdict = 'no' then
        coalesce(s.trust_score, 1.0)
        * exp(-greatest(0, (current_date - r.observed_at)) / 180.0)
      else 0 end
    ), 0)
  into v_report_count, v_last_confirmed, v_yes_weight, v_no_weight
  from public.reports r
  left join public.user_internal_scores s on s.user_id = r.user_id
  where r.shop_id = p_shop_id
    and r.status = 'published';

  if v_report_count = 0 then
    insert into public.shop_verdict_cache (
      shop_id, yes_pct, no_pct, report_count, last_confirmed_at, is_stale, display_status, updated_at
    )
    values (p_shop_id, null, null, 0, null, false, 'unverified', now())
    on conflict (shop_id) do update set
      yes_pct = null,
      no_pct = null,
      report_count = 0,
      last_confirmed_at = null,
      is_stale = false,
      display_status = 'unverified',
      updated_at = now();
    return;
  end if;

  v_total_weight := v_yes_weight + v_no_weight;
  if v_total_weight > 0 then
    v_yes_pct := round((v_yes_weight / v_total_weight) * 100)::integer;
    v_no_pct := 100 - v_yes_pct;
  else
    v_yes_pct := 50;
    v_no_pct := 50;
  end if;

  v_is_stale := (v_last_confirmed is not null and (current_date - v_last_confirmed) >= 180);

  if v_is_stale then
    v_display_status := 'stale';
  elsif v_yes_pct >= 65 then
    v_display_status := 'yes';
  elsif v_no_pct >= 65 then
    v_display_status := 'no';
  else
    v_display_status := 'mixed';
  end if;

  insert into public.shop_verdict_cache (
    shop_id, yes_pct, no_pct, report_count, last_confirmed_at, is_stale, display_status, updated_at
  )
  values (
    p_shop_id, v_yes_pct, v_no_pct, v_report_count, v_last_confirmed, v_is_stale, v_display_status, now()
  )
  on conflict (shop_id) do update set
    yes_pct = excluded.yes_pct,
    no_pct = excluded.no_pct,
    report_count = excluded.report_count,
    last_confirmed_at = excluded.last_confirmed_at,
    is_stale = excluded.is_stale,
    display_status = excluded.display_status,
    updated_at = now();

  if v_report_count >= 3 and (v_yes_pct >= 70 or v_no_pct >= 70) then
    v_majority := case when v_yes_pct >= 70 then 'yes' else 'no' end;

    update public.user_internal_scores s
    set
      trust_score = greatest(
        0.2000,
        least(
          2.0000,
          s.trust_score + case when r.verdict = v_majority then 0.0100 else -0.0500 end
        )
      ),
      updated_at = now()
    from (
      select distinct on (user_id) user_id, verdict
      from public.reports
      where shop_id = p_shop_id and status = 'published'
      order by user_id, created_at desc
    ) r
    where s.user_id = r.user_id;
  end if;
end;
$$;

create or replace function public.trg_recalculate_shop_verdict()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.recalculate_shop_verdict(coalesce(new.shop_id, old.shop_id));
  return coalesce(new, old);
end;
$$;

drop trigger if exists trg_reports_recalc on public.reports;
create trigger trg_reports_recalc
  after insert or update or delete on public.reports
  for each row execute function public.trg_recalculate_shop_verdict();

-- ----------------------------------------------------------------------------
-- RPC: 報告投稿（一律 +5 トークン付与）
-- ----------------------------------------------------------------------------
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

-- ----------------------------------------------------------------------------
-- RPC: たしかに押下
-- ----------------------------------------------------------------------------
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

-- ============================================================================
-- RLS
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.user_internal_scores enable row level security;
alter table public.themes enable row level security;
alter table public.shops enable row level security;
alter table public.reports enable row level security;
alter table public.requests enable row level security;
alter table public.request_tashikanis enable row level security;
alter table public.token_transactions enable row level security;
alter table public.shop_verdict_cache enable row level security;

create policy "profiles_select_own_or_admin" on public.profiles
  for select using (
    auth.uid() = id
    or public.current_user_role() in ('staff', 'admin')
  );

create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "themes_select_active" on public.themes
  for select using (
    is_active = true
    or public.current_user_role() in ('staff', 'admin')
  );

create policy "themes_admin_all" on public.themes
  for all using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

create policy "shops_select_published" on public.shops
  for select using (
    status = 'published'
    or public.current_user_role() in ('staff', 'admin')
  );

create policy "shops_insert_auth" on public.shops
  for insert with check (
    auth.uid() is not null
    and created_by = auth.uid()
    and status = 'published'
  );

create policy "shops_update_staff" on public.shops
  for update using (public.current_user_role() in ('staff', 'admin'))
  with check (public.current_user_role() in ('staff', 'admin'));

create policy "shops_delete_admin" on public.shops
  for delete using (public.current_user_role() = 'admin');

create policy "reports_select_published_or_own" on public.reports
  for select using (
    status = 'published'
    or user_id = auth.uid()
    or public.current_user_role() in ('staff', 'admin')
  );

create policy "reports_update_staff" on public.reports
  for update using (public.current_user_role() in ('staff', 'admin'))
  with check (public.current_user_role() in ('staff', 'admin'));

create policy "reports_delete_admin" on public.reports
  for delete using (public.current_user_role() = 'admin');

create policy "requests_select_visible" on public.requests
  for select using (
    status != 'hidden'
    or public.current_user_role() in ('staff', 'admin')
  );

create policy "requests_insert_auth" on public.requests
  for insert with check (
    auth.uid() is not null
    and user_id = auth.uid()
    and status = 'open'
    and tashikani_count = 0
  );

create policy "requests_update_staff" on public.requests
  for update using (public.current_user_role() in ('staff', 'admin'))
  with check (public.current_user_role() in ('staff', 'admin'));

create policy "requests_delete_admin" on public.requests
  for delete using (public.current_user_role() = 'admin');

create policy "tashikanis_select_own" on public.request_tashikanis
  for select using (auth.uid() = user_id);

create policy "token_tx_select_own" on public.token_transactions
  for select using (auth.uid() = user_id);

create policy "verdict_cache_select_all" on public.shop_verdict_cache
  for select using (true);

revoke all on function public.recalculate_shop_verdict(uuid) from public;
grant execute on function public.submit_report(uuid, text, text, date, text) to authenticated;
grant execute on function public.press_tashikani(uuid) to authenticated;
