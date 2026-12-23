alter table public.themes add column if not exists target_type text not null default 'お店';
alter table public.requests add column if not exists target_type text not null default 'お店';
update public.themes set target_type = 'お店' where slug = 'tantanmen-slotted-spoon';
