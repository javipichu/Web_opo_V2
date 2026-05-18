// Tipos compartidos con la API. Mantener alineados con shapeListItem/shapeDetailItem del backend.

export type ItemType = 'oposicion' | 'subvencion' | 'licitacion' | 'otro';

export type ItemStage =
  | 'convocatoria'
  | 'bolsa'
  | 'proceso_selectivo'
  | 'lista'
  | 'nombramiento'
  | 'adjudicacion_destino'
  | 'resolucion'
  | 'no_accionable'
  | 'otro';

export interface ItemSummary {
  id: number;
  type: ItemType;
  stage: ItemStage | null;
  is_actionable: boolean;
  title: string;
  summary: string | null;
  province: string | null;
  region: string | null;
  level: string | null;
  published_at: string | null;
  source: string | null;
  url_html: string | null;
  created_at: string;
}

export interface ItemDetail extends Omit<ItemSummary, 'url_html'> {
  body: string | null;
  requirements: unknown;
  content_hash: string;
  metadata: Record<string, unknown> | null;
  updated_at: string;
}

// Preview público: subconjunto del detail, sin body ni metadata sensible.
export interface PublicItemPreview {
  id: number;
  type: ItemType;
  stage: ItemStage | null;
  title: string;
  summary: string | null;
  province: string | null;
  region: string | null;
  level: string | null;
  published_at: string | null;
  source: string | null;
  metadata: {
    source: string | null;
    url_html: string | null;
    departamento: string | null;
  } | null;
}

export interface ListResponse {
  items: ItemSummary[];
  has_more: boolean;
  limit: number;
  offset: number;
}

export interface User {
  id: number;
  email: string;
  role: 'user' | 'admin';
  plan: 'free' | 'premium';
  quotaUsed: number;
  quotaResetAt: string;
  mustChangePassword: boolean;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface ListFilters {
  type?: ItemType;
  stage?: ItemStage;
  is_actionable?: boolean;
  region?: string;
  province?: string;
  source?: string;
  search?: string;
  from?: string;
  to?: string;
  limit?: number;
  offset?: number;
}

export type AlertFilters = Omit<ListFilters, 'limit' | 'offset'>;

export interface Alert {
  id: number;
  name: string;
  filters: AlertFilters;
  active: boolean;
  last_seen_at: string;
  created_at: string;
  new_count: number;
  total_count: number;
}

export interface CreateAlertPayload {
  name: string;
  filters: AlertFilters;
}

// Admin
export interface AdminUser {
  id: number;
  email: string;
  role: 'user' | 'admin';
  plan: 'free' | 'premium';
  quota_used: number;
  quota_reset_at: string;
  created_at: string;
  alerts_count: number;
}

export interface AdminUserPatch {
  role?: 'user' | 'admin';
  plan?: 'free' | 'premium';
  quota_used?: number;
}
