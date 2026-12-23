-- ============================================================================
-- Renge Seed Data (第1テーマ + 大阪の担々麺店 9件・全て未確認)
-- ============================================================================

insert into public.themes (slug, title, target_subject, target_item, description, is_active, sort_order)
values (
  'tantanmen-slotted-spoon',
  '担々麺 × 穴あきレンゲ',
  '担々麺',
  '穴あきレンゲ',
  '底に沈んだひき肉やナッツを最後まで逃さずすくうための、穴あきレンゲの有無をみんなで集めるデータベース。',
  true,
  1
)
on conflict (slug) do nothing;

with t as (
  select id from public.themes where slug = 'tantanmen-slotted-spoon'
)
insert into public.shops (theme_id, name, area, address, google_maps_url, status)
select
  t.id,
  v.name,
  v.area,
  v.address,
  'https://www.google.com/maps/search/?api=1&query=' || replace(v.name || ' ' || v.address, ' ', '+'),
  'published'
from t
cross join (
  values
    ('担担専門店 ENISHI 大阪本店', '福島', '大阪市福島区福島5-6-5'),
    ('龍苑', '阿波座', '大阪市西区阿波座1-12-15 龍苑ビル'),
    ('担々麺 渾ひ /Pêle-mêle', '淀屋橋', '大阪市中央区平野町2-2-8 イシモトビルB1F'),
    ('中国酒菜 凛', '淀屋橋', '大阪市中央区平野町2-5-12'),
    ('恒徳居', '道修町', '大阪市中央区道修町2-2-1'),
    ('梅梅 大阪淀屋橋ステーションワン店', '淀屋橋', '大阪市中央区北浜3-6-22 淀屋橋ステーションワン2F'),
    ('中華居酒家 AJITO', '谷町四丁目', '大阪市中央区糸屋町1-2-3'),
    ('da pai dang 105 心斎橋店', '心斎橋', '大阪市中央区心斎橋筋1-8-3 心斎橋パルコB2F'),
    ('一品香', '本庄西', '大阪市北区本庄西1-12-23 メイワビル')
) as v(name, area, address);

insert into public.shop_verdict_cache (shop_id, report_count, display_status)
select id, 0, 'unverified'
from public.shops
on conflict (shop_id) do nothing;
