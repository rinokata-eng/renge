-- ============================================================================
-- 0009: ありそうスコア方式への移行
--
-- 判定を「あり／なし割合%」から「ありそうスコア（0〜100点、50点が中立）」へ。
--   score = 100 * (0.5 + yes_weight^0.75)
--           / (1 + yes_weight^0.75 + no_weight^0.75)
--   weight = trust_score（非公開） * (0.35 + 0.65 * exp(-経過日数 / 300))
--
-- - 反対報告がなければ、古い「あり」1件でも「ありそう」側に寄る
--   （新鮮な1件で約75点、1年前で約69点、2年前で約67点）。
--   鮮度で重みは弱くなるが、下限0.35があるので消えはしない。
-- - 古い「あり」の後に新しい「なし」が来ると一気になさそう側へ傾く
--   （2年前のあり1件＋新鮮ななし1件で約40点）。
-- - 同じ側の報告は指数0.75で効きが緩やかになる
--   （古いあり5件＋新鮮ななし1件で約60点）。
-- - 件数が増えるほど端に近づくが100点／0点にはならない漸近型。
-- - display_status はスコアで決める（>50 yes / <50 no / =50 mixed）。
--   「古い」は is_stale（最終確認180日以上）として独立に持つ。
-- - yes_pct / no_pct は内部用（信頼スコア更新の多数判定）に残す。
--
-- 実行: Supabase SQL Editor（renge-db）でこのファイル全体を実行する。
-- フロントは実行前でも報告一覧から同じ考え方で計算して表示する
-- （信頼度を含まない近似）。実行後は score カラムが正になる。
-- ============================================================================

alter table public.shop_verdict_cache
  add column if not exists score numeric(5, 1) not null default 50.0;

-- 旧シグネチャを落として、信頼スコア更新の有無を選べる形にする
-- （全店再計算のたびに信頼スコアが動かないようにするため）
drop function if exists public.recalculate_shop_verdict(uuid);

create or replace function public.recalculate_shop_verdict(
  p_shop_id uuid,
  p_update_trust boolean default true
)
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
  v_score numeric;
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
        * (0.35 + 0.65 * exp(-greatest(0, (current_date - r.observed_at)) / 300.0))
      else 0 end
    ), 0),
    coalesce(sum(
      case when r.verdict = 'no' then
        coalesce(s.trust_score, 1.0)
        * (0.35 + 0.65 * exp(-greatest(0, (current_date - r.observed_at)) / 300.0))
      else 0 end
    ), 0)
  into v_report_count, v_last_confirmed, v_yes_weight, v_no_weight
  from public.reports r
  left join public.user_internal_scores s on s.user_id = r.user_id
  where r.shop_id = p_shop_id
    and r.status = 'published';

  if v_report_count = 0 then
    insert into public.shop_verdict_cache (
      shop_id, yes_pct, no_pct, report_count, last_confirmed_at, is_stale, display_status, score, updated_at
    )
    values (p_shop_id, null, null, 0, null, false, 'unverified', 50.0, now())
    on conflict (shop_id) do update set
      yes_pct = null,
      no_pct = null,
      report_count = 0,
      last_confirmed_at = null,
      is_stale = false,
      display_status = 'unverified',
      score = 50.0,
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

  -- ありそうスコア: 中立50点への引き（事前重み0.5ずつ）を持つ漸近型。
  -- 同じ側の重み合計は指数0.75で緩やかに効かせる。
  v_score := round(
    (100 * (0.5 + power(v_yes_weight, 0.75))
      / (1 + power(v_yes_weight, 0.75) + power(v_no_weight, 0.75)))::numeric,
    1
  );

  v_is_stale := (v_last_confirmed is not null and (current_date - v_last_confirmed) >= 180);

  if v_score > 50 then
    v_display_status := 'yes';
  elsif v_score < 50 then
    v_display_status := 'no';
  else
    v_display_status := 'mixed';
  end if;

  insert into public.shop_verdict_cache (
    shop_id, yes_pct, no_pct, report_count, last_confirmed_at, is_stale, display_status, score, updated_at
  )
  values (
    p_shop_id, v_yes_pct, v_no_pct, v_report_count, v_last_confirmed, v_is_stale, v_display_status, v_score, now()
  )
  on conflict (shop_id) do update set
    yes_pct = excluded.yes_pct,
    no_pct = excluded.no_pct,
    report_count = excluded.report_count,
    last_confirmed_at = excluded.last_confirmed_at,
    is_stale = excluded.is_stale,
    display_status = excluded.display_status,
    score = excluded.score,
    updated_at = now();

  -- 非公開の信頼スコア更新（従来通り。多数派と一致で微増、逆で減少）
  if p_update_trust and v_report_count >= 3 and (v_yes_pct >= 70 or v_no_pct >= 70) then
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

revoke all on function public.recalculate_shop_verdict(uuid, boolean) from public;

-- 全店再計算（信頼スコアは動かさない）
do $$
declare
  v_shop_id uuid;
begin
  for v_shop_id in select id from public.shops loop
    perform public.recalculate_shop_verdict(v_shop_id, false);
  end loop;
end;
$$;

-- 確認用: スコア順に上位・下位を見る
-- select s.name, c.score, c.report_count, c.last_confirmed_at, c.is_stale, c.display_status
-- from public.shop_verdict_cache c
-- join public.shops s on s.id = c.shop_id
-- where c.report_count > 0
-- order by c.score desc;
