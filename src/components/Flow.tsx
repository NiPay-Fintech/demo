import { useEffect, useRef, useState } from 'react';
import type { LedgerEvent, ShopState } from '../engine/engine';
import { owed } from '../engine/engine';
import { num } from '../format';

// Live scenario: money moving between customers, the shop, its supplier,
// the household and the partner bank. Each new ledger event sends dots along a path.

type Node = 'customers' | 'shop' | 'supplier' | 'bank' | 'home';
const POS: Record<Node, [number, number]> = {
  customers: [90, 200],
  shop: [330, 200],
  supplier: [570, 200],
  bank: [330, 60],
  home: [330, 340],
};
const ROUTE: Partial<Record<LedgerEvent['kind'], [Node, Node, string]>> = {
  sale: ['customers', 'shop', 'var(--lime)'],
  repayment: ['shop', 'bank', 'var(--leaf-light)'],
  draw: ['bank', 'supplier', 'var(--lime)'],
  supplier: ['shop', 'supplier', '#ffffff'],
  withdrawal: ['shop', 'home', 'var(--paper)'],
};

interface Dot { id: number; from: Node; to: Node; color: string; born: number; delay: number }

export function Flow({ state, compact = false }: { state: ShopState; compact?: boolean }) {
  const [dots, setDots] = useState<Dot[]>([]);
  const [now, setNow] = useState(() => performance.now());
  const seen = useRef<number>(-1);
  const nextId = useRef(0);

  // Spawn dots for events we have not animated yet (cap to keep it calm).
  useEffect(() => {
    if (seen.current === -1) {
      seen.current = state.eventSeq;
      return;
    }
    const fresh = state.events.filter((e) => e.seq > seen.current);
    seen.current = state.eventSeq;
    if (!fresh.length) return;
    const t0 = performance.now();
    const add: Dot[] = [];
    fresh.slice(-24).forEach((e, i) => {
      const r = ROUTE[e.kind];
      if (!r) return;
      const count = e.kind === 'draw' || e.kind === 'supplier' ? 3 : 1;
      for (let k = 0; k < count; k++) {
        add.push({ id: nextId.current++, from: r[0], to: r[1], color: r[2], born: t0, delay: i * 90 + k * 120 });
      }
    });
    setDots((d) => [...d.filter((x) => t0 - x.born - x.delay < 1400), ...add]);
  }, [state.eventSeq, state.events]);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      setNow(performance.now());
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const label = (n: Node, title: string, sub: string) => {
    const [x, y] = POS[n];
    return (
      <g key={n}>
        <rect x={x - 70} y={y - 30} width={140} height={60} rx={14} className={`node node-${n}`} />
        <text x={x} y={y - 4} textAnchor="middle" className="node-title">{title}</text>
        <text x={x} y={y + 16} textAnchor="middle" className="node-sub">{sub}</text>
      </g>
    );
  };

  const line = (a: Node, b: Node) => {
    const [x1, y1] = POS[a];
    const [x2, y2] = POS[b];
    return <line key={a + b} x1={x1} y1={y1} x2={x2} y2={y2} className="flow-line" />;
  };

  return (
    <svg viewBox="0 0 660 400" className={`flow ${compact ? 'compact' : ''}`} role="img" aria-label="Money flowing between customers, shop, supplier, household and bank">
      {line('customers', 'shop')}
      {line('shop', 'supplier')}
      {line('shop', 'bank')}
      {line('bank', 'supplier')}
      {line('shop', 'home')}
      {dots.map((d) => {
        const t = (now - d.born - d.delay) / 1100;
        if (t < 0 || t > 1) return null;
        const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const [x1, y1] = POS[d.from];
        const [x2, y2] = POS[d.to];
        return <circle key={d.id} cx={x1 + (x2 - x1) * e} cy={y1 + (y2 - y1) * e} r={7} fill={d.color} className="dot" />;
      })}
      {label('customers', 'Customers', 'pay by code')}
      {label('shop', state.persona.name, `wallet ${num(Math.max(0, state.wallet))}`)}
      {label('supplier', 'Supplier', `paid ${num(state.totals.supplierPaid)}`)}
      {label('bank', 'Partner bank', `owed ${num(owed(state))}`)}
      {label('home', 'Household', 'cash out')}
      <text x={330} y={392} textAnchor="middle" className="node-sub">Day {state.day}</text>
    </svg>
  );
}
