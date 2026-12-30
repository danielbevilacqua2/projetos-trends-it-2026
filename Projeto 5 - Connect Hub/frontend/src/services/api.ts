import type { ApiErrorShape, AuthResponse, Contact, ContactPayload, User } from '../types';

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: Record<string, string>;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: Record<string, string>
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3001').replace(/\/$/, '');

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  token?: string | null;
  skipUnauthorizedHandler?: boolean;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, token, skipUnauthorizedHandler = false } = options;

  const headers: Record<string, string> = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      0,
      'NETWORK_ERROR',
      'Não foi possível conectar ao servidor. Verifique sua conexão e se a API está em execução.'
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const errShape = (data ?? {}) as ApiErrorShape;
    const code = errShape.error?.code || 'REQUEST_FAILED';
    const message =
      errShape.error?.message || `Erro ao processar requisição (HTTP ${response.status}).`;
    const details = errShape.error?.details;

    if (response.status === 401 && !skipUnauthorizedHandler && unauthorizedHandler) {
      unauthorizedHandler();
    }

    throw new ApiError(response.status, code, message, details);
  }

  return data as T;
}

export const api = {
  register(payload: { name: string; email: string; password: string }): Promise<AuthResponse> {
    return request<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: payload,
      skipUnauthorizedHandler: true,
    });
  },

  login(payload: { email: string; password: string }): Promise<AuthResponse> {
    return request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: payload,
      skipUnauthorizedHandler: true,
    });
  },

  getMe(token: string): Promise<{ user: User }> {
    return request<{ user: User }>('/api/auth/me', {
      method: 'GET',
      token,
    });
  },

  listContacts(token: string, search?: string): Promise<{ contacts: Contact[] }> {
    const query = search?.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
    return request<{ contacts: Contact[] }>(`/api/contacts${query}`, {
      method: 'GET',
      token,
    });
  },

  createContact(token: string, payload: ContactPayload): Promise<{ contact: Contact }> {
    return request<{ contact: Contact }>('/api/contacts', {
      method: 'POST',
      token,
      body: payload,
    });
  },

  updateContact(
    token: string,
    id: number,
    payload: ContactPayload
  ): Promise<{ contact: Contact }> {
    return request<{ contact: Contact }>(`/api/contacts/${id}`, {
      method: 'PUT',
      token,
      body: payload,
    });
  },

  deleteContact(token: string, id: number): Promise<void> {
    return request<void>(`/api/contacts/${id}`, {
      method: 'DELETE',
      token,
    });
  },
};
