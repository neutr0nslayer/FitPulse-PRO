import { AuthResponse, LoginPayload, SignupPayload, User, UserSettingsPayload } from '../types/auth';
import { GoalTarget, UserExtras, WeightRecord } from '../types/health';

const TOKEN_KEY = 'fitpulse_auth_token_v1';
const API_BASE_KEY = 'fitpulse_api_base_url_v1';

export function getApiBaseUrl(): string {
  try {
    const saved = localStorage.getItem(API_BASE_KEY);
    if (saved !== null && saved.trim() !== '') return saved.trim().replace(/\/$/, '');
  } catch {
    // ignore
  }
  return (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
}

export function setApiBaseUrl(url: string): void {
  const cleaned = url.trim().replace(/\/$/, '');
  if (cleaned) {
    localStorage.setItem(API_BASE_KEY, cleaned);
  } else {
    localStorage.removeItem(API_BASE_KEY);
  }
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function apiFetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const baseUrl = getApiBaseUrl();
  const response = await fetch(`${baseUrl}/api${endpoint}`, {
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type') || '';
  let data: any;

  if (contentType.includes('application/json')) {
    data = await response.json();
  } else {
    const text = await response.text();
    if (!response.ok) {
      throw new Error(`API request failed with status ${response.status}: ${text.slice(0, 120)}`);
    }
    // Received HTML when expecting JSON (e.g. proxy misconfiguration or backend not running)
    throw new Error('API server returned an HTML response instead of JSON. Ensure the backend Express server is running and proxying /api requests.');
  }

  if (!response.ok) {
    throw new Error(data.error || 'An error occurred during API call');
  }

  return data as T;
}

export const api = {
  // Auth API
  signup: (payload: SignupPayload): Promise<AuthResponse> =>
    apiFetch<AuthResponse>('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: LoginPayload): Promise<AuthResponse> =>
    apiFetch<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getCurrentUser: (): Promise<User> =>
    apiFetch<User>('/auth/me'),

  updateSettings: (payload: UserSettingsPayload): Promise<User> =>
    apiFetch<User>('/auth/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  // Records API
  getRecords: (): Promise<WeightRecord[]> =>
    apiFetch<WeightRecord[]>('/records'),

  addRecord: (record: WeightRecord): Promise<WeightRecord> =>
    apiFetch<WeightRecord>('/records', {
      method: 'POST',
      body: JSON.stringify(record),
    }),

  deleteRecord: (id: string): Promise<{ success: boolean; deletedId: string }> =>
    apiFetch<{ success: boolean; deletedId: string }>(`/records/${id}`, {
      method: 'DELETE',
    }),

  importRecords: (records: WeightRecord[]): Promise<{ success: boolean; count: number }> =>
    apiFetch<{ success: boolean; count: number }>('/records/import', {
      method: 'POST',
      body: JSON.stringify(records),
    }),

  // Goal API
  getGoal: (): Promise<GoalTarget> =>
    apiFetch<GoalTarget>('/goal'),

  updateGoal: (goal: GoalTarget): Promise<GoalTarget> =>
    apiFetch<GoalTarget>('/goal', {
      method: 'PUT',
      body: JSON.stringify(goal),
    }),

  // User Extras API (GLP-1, shots, symptoms, measurements, reminders, TDEE)
  getExtras: (): Promise<UserExtras | null> =>
    apiFetch<UserExtras | null>('/extras'),

  updateExtras: (extras: UserExtras): Promise<UserExtras> =>
    apiFetch<UserExtras>('/extras', {
      method: 'PUT',
      body: JSON.stringify(extras),
    }),
};
