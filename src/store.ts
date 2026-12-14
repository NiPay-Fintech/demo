// Saving and loading demo shops.
// With VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY set, shops are saved in
// Supabase (shared across phones and laptops). Without them, they are saved in
// this browser only, so the demo still works offline.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { ShopState } from './engine/engine';

export interface SavedShop {
  id: string;
  label: string;
  state: ShopState;
  updatedAt: string;
}

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null;

export const backend = supabase ? 'cloud' : 'this-device';

const LS_KEY = 'nipay-demo-shops-v1';

function lsAll(): Record<string, SavedShop> {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY) || '{}');
  } catch {
    return {};
  }
}
function lsWrite(all: Record<string, SavedShop>) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(all));
  } catch {
    /* storage full or blocked: the demo keeps running in memory */
  }
}

export function newShopId(): string {
  const a = 'abcdefghjkmnpqrstuvwxyz23456789';
  let s = '';
  for (let i = 0; i < 6; i++) s += a[Math.floor(Math.random() * a.length)];
  return s;
}

export async function saveShop(shop: SavedShop): Promise<void> {
  shop.updatedAt = new Date().toISOString();
  const all = lsAll();
  all[shop.id] = shop;
  lsWrite(all);
  if (supabase) {
    const { error } = await supabase.from('demo_shops').upsert({
      id: shop.id,
      label: shop.label,
      state: shop.state,
      updated_at: shop.updatedAt,
    });
    if (error) console.warn('Cloud save failed, kept on this device', error.message);
  }
}

export async function loadShop(id: string): Promise<SavedShop | null> {
  if (supabase) {
    const { data, error } = await supabase
      .from('demo_shops')
      .select('id,label,state,updated_at')
      .eq('id', id)
      .maybeSingle();
    if (!error && data) {
      return { id: data.id, label: data.label, state: data.state as ShopState, updatedAt: data.updated_at };
    }
  }
  return lsAll()[id] ?? null;
}

export async function listShops(): Promise<SavedShop[]> {
  if (supabase) {
    const { data, error } = await supabase
      .from('demo_shops')
      .select('id,label,state,updated_at')
      .order('updated_at', { ascending: false })
      .limit(30);
    if (!error && data) {
      return data.map((d) => ({ id: d.id, label: d.label, state: d.state as ShopState, updatedAt: d.updated_at }));
    }
  }
  return Object.values(lsAll()).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
