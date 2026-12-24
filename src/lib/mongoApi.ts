import {
  DayOfWeek,
  DayPlanState,
  GroceryItem,
  PantryItem,
  UserProfile,
} from '../types';

export interface DbStatusResponse {
  configured: boolean;
  connected: boolean;
  dbName?: string;
  message?: string;
}

export interface RemoteStateResponse {
  seeded: boolean;
  profile: UserProfile | null;
  weeklyPlan: Partial<Record<DayOfWeek, DayPlanState>>;
  pantryItems: PantryItem[];
  groceryItems: GroceryItem[];
}

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options?.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(typeof data?.error === 'string' ? data.error : `Request failed (${res.status})`);
  }
  return data as T;
}

export const mongoApi = {
  getStatus: () => requestJson<DbStatusResponse>('/api/db-status'),
  getState: () => requestJson<RemoteStateResponse>('/api/state'),
  seed: (payload: {
    profile: UserProfile;
    weeklyPlan: Record<DayOfWeek, DayPlanState>;
    pantryItems: PantryItem[];
    groceryItems: GroceryItem[];
  }) =>
    requestJson<{ ok: boolean }>('/api/seed', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  saveProfile: (profile: UserProfile) =>
    requestJson<UserProfile>('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(profile),
    }),
  saveDayPlan: (day: DayOfWeek, plan: DayPlanState) =>
    requestJson<{ day: DayOfWeek; plan: DayPlanState }>(`/api/weekly-plan/${encodeURIComponent(day)}`, {
      method: 'PUT',
      body: JSON.stringify(plan),
    }),
  addPantryItem: (item: PantryItem) =>
    requestJson<PantryItem>('/api/pantry', {
      method: 'POST',
      body: JSON.stringify(item),
    }),
  updatePantryItem: (id: string, updates: Partial<PantryItem>) =>
    requestJson<{ ok: boolean }>(`/api/pantry/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    }),
  deletePantryItem: (id: string) =>
    requestJson<{ ok: boolean }>(`/api/pantry/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  addGroceryItem: (item: GroceryItem) =>
    requestJson<GroceryItem>('/api/grocery', {
      method: 'POST',
      body: JSON.stringify(item),
    }),
  batchAddGroceryItems: (items: GroceryItem[]) =>
    requestJson<{ ok: boolean; count: number }>('/api/grocery/batch', {
      method: 'POST',
      body: JSON.stringify({ items }),
    }),
  updateGroceryItem: (id: string, updates: Partial<GroceryItem>) =>
    requestJson<{ ok: boolean }>(`/api/grocery/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    }),
  deleteGroceryItem: (id: string) =>
    requestJson<{ ok: boolean }>(`/api/grocery/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  clearCheckedGroceries: () =>
    requestJson<{ ok: boolean; deletedCount: number }>('/api/grocery/clear-checked', {
      method: 'POST',
    }),
  stockCheckedGroceries: () =>
    requestJson<{ ok: boolean; restocked: PantryItem[] }>('/api/grocery/stock-checked', {
      method: 'POST',
    }),
};
