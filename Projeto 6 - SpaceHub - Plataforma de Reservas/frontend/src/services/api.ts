import type {
  BookedRange,
  Booking,
  MyBookingsResponse,
  SearchFilters,
  Space,
  User,
  UserRole,
} from '../types';

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? '';

export function resolveImageUrl(imageUrl: string): string {
  if (!imageUrl) return '';
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    return imageUrl;
  }
  return `${API_BASE}${imageUrl}`;
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(message: string, status: number, code = 'API_ERROR') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function requestJson<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!(options.body instanceof FormData) && options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message = data?.error?.message ?? 'Erro ao comunicar com o servidor.';
    const code = data?.error?.code ?? 'API_ERROR';
    throw new ApiError(message, response.status, code);
  }

  return data as T;
}

export const api = {
  register(payload: { name: string; email: string; password: string; role: UserRole }) {
    return requestJson<{ token: string; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(payload: { email: string; password: string }) {
    return requestJson<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  me(token: string) {
    return requestJson<{ user: User }>('/api/auth/me', { method: 'GET' }, token);
  },

  logout(token: string) {
    return requestJson<{ message: string }>('/api/auth/logout', { method: 'POST' }, token);
  },

  searchSpaces(filters: Partial<SearchFilters>) {
    const params = new URLSearchParams();
    if (filters.location?.trim()) params.set('location', filters.location.trim());
    if (filters.amenities && filters.amenities.length > 0) {
      params.set('amenities', filters.amenities.join(','));
    }
    if (filters.checkIn) params.set('checkIn', filters.checkIn);
    if (filters.checkOut) params.set('checkOut', filters.checkOut);

    const qs = params.toString();
    return requestJson<{ spaces: Space[] }>(`/api/spaces${qs ? `?${qs}` : ''}`, {
      method: 'GET',
    });
  },

  getSpaceDetails(spaceId: number) {
    return requestJson<{ space: Space; bookedRanges: BookedRange[] }>(`/api/spaces/${spaceId}`, {
      method: 'GET',
    });
  },

  listHostSpaces(token: string) {
    return requestJson<{ spaces: Space[] }>('/api/host/spaces', { method: 'GET' }, token);
  },

  createSpace(token: string, formData: FormData) {
    return requestJson<{ space: Space }>(
      '/api/spaces',
      { method: 'POST', body: formData },
      token,
    );
  },

  updateSpace(token: string, spaceId: number, formData: FormData) {
    return requestJson<{ space: Space }>(
      `/api/spaces/${spaceId}`,
      { method: 'PUT', body: formData },
      token,
    );
  },

  deleteSpace(token: string, spaceId: number) {
    return requestJson<{ message: string }>(
      `/api/spaces/${spaceId}`,
      { method: 'DELETE' },
      token,
    );
  },

  createBooking(token: string, payload: { spaceId: number; checkIn: string; checkOut: string }) {
    return requestJson<{ booking: Booking }>(
      '/api/bookings',
      { method: 'POST', body: JSON.stringify(payload) },
      token,
    );
  },

  getMyBookings(token: string) {
    return requestJson<MyBookingsResponse>('/api/bookings/me', { method: 'GET' }, token);
  },

  cancelBooking(token: string, bookingId: number) {
    return requestJson<{ booking: Booking }>(
      `/api/bookings/${bookingId}/cancel`,
      { method: 'PATCH' },
      token,
    );
  },
};
