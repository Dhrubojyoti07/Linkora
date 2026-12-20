import type {
  AnalyticsOverview,
  AnalyticsRangePreset,
  LinkStatus,
  PaginationInfo,
  ServiceHealth,
  ShortLink,
  User,
  UserSession,
} from '@/types';

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');

export class ApiClientError extends Error {
  statusCode: number;
  code: string;
  details?: Array<{ field: string; message: string }>;

  constructor(
    message: string,
    statusCode: number,
    code = 'API_ERROR',
    details?: Array<{ field: string; message: string }>
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

let cachedCsrfToken: string | null = null;
let refreshPromise: Promise<boolean> | null = null;

export function setCsrfToken(token: string | null) {
  cachedCsrfToken = token;
}

export async function ensureCsrfToken(): Promise<string> {
  if (cachedCsrfToken) {
    return cachedCsrfToken;
  }
  const response = await fetch(`${API_BASE_URL}/api/auth/csrf`, {
    method: 'GET',
    credentials: 'include',
  });
  if (!response.ok) {
    throw new ApiClientError('Failed to initialize security token', response.status, 'CSRF_INIT_FAILED');
  }
  const data = await response.json();
  cachedCsrfToken = data.csrfToken;
  return cachedCsrfToken as string;
}

async function attemptTokenRefresh(): Promise<boolean> {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    try {
      const csrf = await ensureCsrfToken();
      const response = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrf,
        },
      });
      if (!response.ok) {
        return false;
      }
      const data = await response.json();
      if (data.csrfToken) {
        setCsrfToken(data.csrfToken);
      }
      return true;
    } catch {
      return false;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

interface RequestOptions extends RequestInit {
  skipAuthRefresh?: boolean;
}

async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const isMutating = !['GET', 'HEAD', 'OPTIONS'].includes(method);
  const headers = new Headers(options.headers || {});

  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (isMutating && path.startsWith('/api')) {
    const csrf = await ensureCsrfToken();
    headers.set('X-CSRF-Token', csrf);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    method,
    headers,
    credentials: 'include',
  });

  if (response.status === 403 && isMutating && !options.skipAuthRefresh) {
    const errorClone = await response.clone().json().catch(() => null);
    if (errorClone?.code === 'CSRF_VALIDATION_FAILED') {
      setCsrfToken(null);
      const freshCsrf = await ensureCsrfToken();
      headers.set('X-CSRF-Token', freshCsrf);
      const retryRes = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        method,
        headers,
        credentials: 'include',
      });
      if (retryRes.ok) {
        return retryRes.json();
      }
    }
  }

  if (
    response.status === 401 &&
    !options.skipAuthRefresh &&
    path !== '/api/auth/login' &&
    path !== '/api/auth/signup' &&
    path !== '/api/auth/refresh'
  ) {
    const refreshed = await attemptTokenRefresh();
    if (refreshed) {
      return apiRequest<T>(path, { ...options, skipAuthRefresh: true });
    }
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiClientError(
      payload?.message || 'Request failed',
      response.status,
      payload?.code || 'REQUEST_FAILED',
      payload?.details
    );
  }

  if (payload?.csrfToken) {
    setCsrfToken(payload.csrfToken);
  }

  return payload as T;
}

export const authApi = {
  signup: (data: { name: string; email: string; password: string }) =>
    apiRequest<{ success: boolean; user: User; csrfToken: string }>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  login: (data: { email: string; password: string }) =>
    apiRequest<{ success: boolean; user: User; csrfToken: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  logout: () =>
    apiRequest<{ success: boolean }>('/api/auth/logout', {
      method: 'POST',
      skipAuthRefresh: true,
    }),

  me: () => apiRequest<{ success: boolean; user: User }>('/api/auth/me'),

  updateProfile: (data: { name: string; avatarColor?: string }) =>
    apiRequest<{ success: boolean; user: User }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    apiRequest<{ success: boolean; message: string }>('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getSessions: () => apiRequest<{ success: boolean; sessions: UserSession[] }>('/api/auth/sessions'),

  revokeSession: (sessionId: string) =>
    apiRequest<{ success: boolean }>(`/api/auth/sessions/${sessionId}`, {
      method: 'DELETE',
    }),
};

export interface ListLinksParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: 'all' | 'active' | 'paused' | 'disabled' | 'expired';
  sortBy?: 'createdAt' | 'clickCount' | 'lastClickedAt' | 'title';
  sortOrder?: 'asc' | 'desc';
}

export const linksApi = {
  list: (params: ListLinksParams = {}) => {
    const query = new URLSearchParams();
    if (params.page) query.set('page', String(params.page));
    if (params.limit) query.set('limit', String(params.limit));
    if (params.search) query.set('search', params.search);
    if (params.status && params.status !== 'all') query.set('status', params.status);
    if (params.sortBy) query.set('sortBy', params.sortBy);
    if (params.sortOrder) query.set('sortOrder', params.sortOrder);
    const qs = query.toString();
    return apiRequest<{ success: boolean; items: ShortLink[]; pagination: PaginationInfo }>(
      `/api/links${qs ? `?${qs}` : ''}`
    );
  },

  create: (data: {
    originalUrl: string;
    customAlias?: string | null;
    title?: string;
    expiresAt?: string | null;
    password?: string | null;
  }) =>
    apiRequest<{ success: boolean; link: ShortLink }>('/api/links', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (
    id: string,
    data: {
      originalUrl?: string;
      customAlias?: string;
      title?: string;
      status?: LinkStatus;
      expiresAt?: string | null;
      password?: string | null;
      removePassword?: boolean;
    }
  ) =>
    apiRequest<{ success: boolean; link: ShortLink }>(`/api/links/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  remove: (id: string) =>
    apiRequest<{ success: boolean }>(`/api/links/${id}`, {
      method: 'DELETE',
    }),
};

export const analyticsApi = {
  overview: (params: {
    range: AnalyticsRangePreset;
    startDate?: string;
    endDate?: string;
    linkId?: string;
  }) => {
    const query = new URLSearchParams();
    query.set('range', params.range);
    if (params.startDate) query.set('startDate', params.startDate);
    if (params.endDate) query.set('endDate', params.endDate);
    if (params.linkId) query.set('linkId', params.linkId);
    return apiRequest<{ success: boolean; analytics: AnalyticsOverview }>(
      `/api/analytics/overview?${query.toString()}`
    );
  },
};

export const publicApi = {
  getHealth: () => apiRequest<ServiceHealth>('/health', { skipAuthRefresh: true }),

  getProtectedMeta: (code: string) =>
    apiRequest<{ success: boolean; shortCode: string; title: string; hasPassword: boolean }>(
      `/api/public/links/${encodeURIComponent(code)}`,
      { skipAuthRefresh: true }
    ),

  unlockLink: (code: string, password: string) =>
    apiRequest<{ success: boolean; redirectUrl: string }>(
      `/api/public/links/${encodeURIComponent(code)}/unlock`,
      {
        method: 'POST',
        body: JSON.stringify({ password }),
        skipAuthRefresh: true,
      }
    ),
};
