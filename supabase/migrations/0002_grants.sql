-- Renge Phase 2 fix: table grants for Data API roles.
-- RLS policies from 0001 remain the access control layer.

grant select on public.themes, public.shops, public.reports,
  public.requests, public.shop_verdict_cache to anon;

grant select, insert, update, delete on public.profiles, public.themes,
  public.shops, public.reports, public.requests, public.request_tashikanis,
  public.token_transactions, public.shop_verdict_cache to authenticated;

grant select on public.public_profiles to anon, authenticated;

grant all on public.profiles, public.user_internal_scores, public.themes,
  public.shops, public.reports, public.requests, public.request_tashikanis,
  public.token_transactions, public.shop_verdict_cache to service_role;
