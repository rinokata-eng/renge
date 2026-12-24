export type UserRole = 'member' | 'staff' | 'admin';
export type VerdictDisplayStatus = 'yes' | 'no' | 'mixed' | 'unverified' | 'stale';
export interface Theme { id: string; slug: string; title: string; target_subject: string; target_item: string; description: string | null; is_active: boolean; sort_order: number; created_at: string; }
export interface ShopVerdictSummary { yes_pct: number | null; no_pct: number | null; report_count: number; last_confirmed_at: string | null; is_stale: boolean; display_status: VerdictDisplayStatus; score?: number | null; }
export interface ShopWithVerdict { id: string; theme_id: string; name: string; area: string; address: string; google_maps_url: string | null; google_place_id: string | null; lat: number | null; lng: number | null; status: 'pending' | 'published' | 'hidden'; created_at: string; shop_verdict_cache: ShopVerdictSummary | null; }
export interface ReportItem { id: string; shop_id: string; user_id: string; verdict: 'yes' | 'no'; observed_at: string; observed_date_type: 'approx' | 'exact'; comment: string | null; status: 'pending' | 'published' | 'hidden'; created_at: string; }
export interface RequestItem { id: string; user_id: string; title: string; description: string | null; tashikani_count: number; status: 'open' | 'adopted' | 'hidden'; created_at: string; }
export interface TokenTransaction { id: string; amount: number; reason: string; ref_type: 'report' | 'request' | null; ref_id: string | null; created_at: string; }
