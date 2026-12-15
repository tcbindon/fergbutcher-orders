const ENDPOINT = '/.netlify/functions/item-groups';

export interface ItemGroupRow {
  id: string;
  kind: 'alias' | 'distinct';
  source_name: string;
  target_name: string;
  created_at: string;
}

async function request<T>(query: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${ENDPOINT}?${query}`, init);
  } catch {
    throw new Error('Could not connect. Check the internet connection and try again.');
  }
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(json?.error || `Request failed (${res.status})`);
  return json as T;
}

const post = (action: string, body: unknown) =>
  request<{ success: boolean }>(`action=${action}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

export const itemGroupsService = {
  async list(): Promise<ItemGroupRow[]> {
    const json = await request<{ groups?: unknown }>('action=list');
    if (!Array.isArray(json?.groups)) throw new Error('Unexpected reply from the groupings store');
    return json.groups as ItemGroupRow[];
  },
  group: (target: string, sources: string[]) => post('group', { target, sources }),
  markDistinct: (a: string, b: string) => post('distinct', { a, b }),
  rename: (from: string, to: string) => post('rename', { from, to }),
  remove: (id: string) => request<{ success: boolean }>(`action=delete&id=${encodeURIComponent(id)}`, { method: 'DELETE' }),
  ungroup: (target: string) => request<{ success: boolean }>(`action=ungroup&target=${encodeURIComponent(target)}`, { method: 'DELETE' }),
};
