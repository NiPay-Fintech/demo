import { useCallback, useEffect, useRef, useState } from 'react';
import {
  clone, createShop, DEFAULT_PARAMS, endDay, paySupplier, receivePayment,
  simulateDay, type PayResult, type ShopState,
} from './engine/engine';
import { personaById } from './engine/personas';
import { loadShop, newShopId, saveShop, type SavedShop } from './store';

/** Loads a demo shop by id (or makes one), applies actions, and saves after each change. */
export function useShop(id: string | null, personaId = 'aline', poll = false, label?: string) {
  const [shop, setShop] = useState<SavedShop | null>(null);
  const [lastPay, setLastPay] = useState<PayResult | null>(null);
  const latest = useRef<SavedShop | null>(null);
  latest.current = shop;

  useEffect(() => {
    let alive = true;
    (async () => {
      const found = id ? await loadShop(id) : null;
      if (!alive) return;
      if (found) setShop(found);
      else {
        const p = personaById(personaId);
        const s: SavedShop = {
          id: id ?? newShopId(),
          label: label?.trim() || `${p.name}'s shop`,
          state: createShop(p, DEFAULT_PARAMS, Math.floor(Math.random() * 1e6)),
          updatedAt: new Date().toISOString(),
        };
        setShop(s);
        void saveShop(s);
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, personaId]);

  // Audience screens follow the presenter: re-load every few seconds.
  useEffect(() => {
    if (!poll || !id) return;
    const timer = setInterval(async () => {
      const found = await loadShop(id);
      if (found && latest.current && found.updatedAt > latest.current.updatedAt) setShop(found);
    }, 3000);
    return () => clearInterval(timer);
  }, [poll, id]);

  const update = useCallback((fn: (s: ShopState) => void) => {
    const cur = latest.current;
    if (!cur) return;
    const next: SavedShop = { ...cur, state: clone(cur.state) };
    fn(next.state);
    setShop(next);
    void saveShop(next);
  }, []);

  const replace = useCallback((state: ShopState, label?: string) => {
    const cur = latest.current;
    if (!cur) return;
    const next: SavedShop = { ...cur, state, label: label ?? cur.label };
    setShop(next);
    void saveShop(next);
  }, []);

  return {
    shop,
    lastPay,
    clearLastPay: () => setLastPay(null),
    receive: (amount: number) => update((s) => receivePayment(s, amount)),
    pay: (amount: number) =>
      update((s) => {
        setLastPay(paySupplier(s, amount));
      }),
    nextDay: () => update((s) => endDay(s)),
    simulate: (days: number) =>
      update((s) => {
        for (let i = 0; i < days; i++) simulateDay(s);
      }),
    update,
    replace,
  };
}
