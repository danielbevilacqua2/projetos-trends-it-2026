export interface User {
  id: number;
  name: string;
  email: string;
  created_at: string;
}

export interface Contact {
  id: number;
  user_id: number;
  name: string;
  email: string;
  phone: string;
  company: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface ContactPayload {
  name: string;
  email: string;
  phone: string;
  company: string;
  notes: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface ApiErrorShape {
  error?: {
    code?: string;
    message?: string;
    details?: Record<string, string>;
  };
}
