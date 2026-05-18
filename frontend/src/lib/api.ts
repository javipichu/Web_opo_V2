import type {
  AdminUser,
  AdminUserPatch,
  Alert,
  AuthResponse,
  CreateAlertPayload,
  ItemDetail,
  ItemSummary,
  ListFilters,
  ListResponse,
  PublicItemPreview,
  User,
} from './types';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? 'http://localhost:3001';

export class ApiError extends Error {
  status: number;
  details?: unknown;
  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

const TOKEN_KEY = 'radar.token';

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null) {
  if (typeof window === 'undefined') return;
  if (token) window.localStorage.setItem(TOKEN_KEY, token);
  else window.localStorage.removeItem(TOKEN_KEY);
}

// Callback global para reaccionar a 401 (token expirado/invalidado).
// El AuthProvider lo registra y dispara logout cuando se invoca.
let onUnauthorized: (() => void) | null = null;
export function setOnUnauthorized(handler: (() => void) | null) {
  onUnauthorized = handler;
}

async function request<T>(
  path: string,
  init: RequestInit & { auth?: boolean } = {},
): Promise<T> {
  const { auth = false, headers, ...rest } = init;
  const finalHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((headers as Record<string, string>) ?? {}),
  };
  if (auth) {
    const token = getStoredToken();
    if (token) finalHeaders.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, { ...rest, headers: finalHeaders });
  const text = await res.text();
  const data = text ? safeJson(text) : null;

  if (!res.ok) {
    const message =
      (data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
        ? data.error
        : null) ?? `HTTP ${res.status}`;
    const details =
      data && typeof data === 'object' && 'details' in data ? data.details : undefined;
    // 401 en una petición autenticada = sesión inválida o caducada.
    // Disparamos el handler global para que el AuthProvider haga logout.
    if (res.status === 401 && auth && onUnauthorized) {
      onUnauthorized();
    }
    throw new ApiError(res.status, message, details);
  }
  return data as T;
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// ---- Endpoints ----

export const api = {
  register: (email: string, password: string) =>
    request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  login: (email: string, password: string) =>
    request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  me: () => request<{ user: User }>('/auth/me', { auth: true }),

  changePassword: (newPassword: string, currentPassword?: string) =>
    request<{ ok: true }>('/auth/change-password', {
      method: 'POST',
      auth: true,
      body: JSON.stringify({
        new_password: newPassword,
        ...(currentPassword ? { current_password: currentPassword } : {}),
      }),
    }),

  listItems: (filters: ListFilters) => {
    const qs = buildQueryString(filters);
    return request<ListResponse>(`/api/items${qs}`, { auth: true });
  },

  getItem: (id: number) =>
    request<{ item: ItemDetail }>(`/api/items/${id}`, { auth: true }),

  // Público: para la landing y exploración pre-login.
  listHighlights: (limit = 6) =>
    request<{ items: ItemSummary[] }>(`/api/public/highlights?limit=${limit}`),

  // Preview público de un item (sin body)
  getItemPreview: (id: number) =>
    request<{ item: PublicItemPreview }>(`/api/public/items/${id}`),

  listAlerts: () => request<{ alerts: Alert[] }>('/api/alerts', { auth: true }),

  createAlert: (payload: CreateAlertPayload) =>
    request<{ alert: Alert }>('/api/alerts', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),

  deleteAlert: (id: number) =>
    request<null>(`/api/alerts/${id}`, { method: 'DELETE', auth: true }),

  markAlertSeen: (id: number) =>
    request<{ alert: Alert }>(`/api/alerts/${id}/seen`, {
      method: 'PATCH',
      auth: true,
    }),

  // Admin
  adminListUsers: () =>
    request<{ users: AdminUser[] }>('/api/admin/users', { auth: true }),

  adminPatchUser: (id: number, payload: AdminUserPatch) =>
    request<{ user: AdminUser }>(`/api/admin/users/${id}`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),

  adminDeleteUser: (id: number) =>
    request<null>(`/api/admin/users/${id}`, {
      method: 'DELETE',
      auth: true,
    }),

  adminResetPassword: (id: number) =>
    request<{ email: string; temp_password: string }>(
      `/api/admin/users/${id}/reset-password`,
      { method: 'POST', auth: true },
    ),
};

function buildQueryString(filters: ListFilters): string {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(filters)) {
    if (v === undefined || v === null || v === '') continue;
    params.set(k, String(v));
  }
  const s = params.toString();
  return s ? `?${s}` : '';
}
