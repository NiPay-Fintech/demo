import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  available, computeLimit, createShop, owed, simulateDay, type ShopState,
} from '../engine/engine';
import { PERSONAS, personaById } from '../engine/personas';
import { Flow } from '../components/Flow';
import { Lockup } from '../components/Brand';
import { num, rwf } from '../format';
import { useShop } from '../useShop';
import { backend } from '../store';

function Chart({ s }: { s: ShopState }) {
  const data = s.snapshots.slice(-180);
  if (data.length < 2) return <div className="chart-empty">Run a few days to see the chart</div>;
  const W = 640, H = 220, P = 32;
  const max = Math.max(1, ...data.map((d) => Math.max(d.owed, d.limit)));
  const x = (i: number) => P + (i / (data.length - 1)) * (W - 2 * P);
  const y = (v: number) => H - P - (v / max) * (H - 2 * P);
  const path = (k: 'owed' | 'limit') => data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d[k]).toFixed(1)}`).join(' ');
  const last = data[data.length - 1];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label="Restock credit owed against the limit over time">
      <line x1={P} x2={W - P} y1={H - P} y2={H - P} className="axis" />
      <path d={path('limit')} className="line-limit" />
      <path d={path('owed')} className="line-owed" />
      <text x={W - P} y={y(last.limit) - 6} textAnchor="end" className="chart-label muted">Limit {num(last.limit)}</text>
      <text x={W - P} y={Math.min(H - P - 4, y(last.owed) + 16)} textAnchor="end" className="chart-label leaf">Owed {num(last.owed)}</text>
      <text x={P} y={H - 10} className="chart-label muted">Day {data[0].day}</text>
      <text x={W - P} y={H - 10} textAnchor="end" className="chart-label muted">Day {last.day}</text>
    </svg>
  );
}

function Slider(props: { label: string; value: number; min: number; max: number; step: number; fmt: (v: number) => string; onChange: (v: number) => void; hint?: string }) {
  return (
    <label className="slider">
      <span className="row between"><span>{props.label}</span><strong>{props.fmt(props.value)}</strong></span>
      <input type="range" min={props.min} max={props.max} step={props.step} value={props.value} onChange={(e) => props.onChange(Number(e.target.value))} />
      {props.hint && <span className="small muted">{props.hint}</span>}
    </label>
  );
}

export function Presenter({ id, personaId }: { id: string; personaId: string }) {
  const { shop, update, replace, simulate } = useShop(id, personaId);
  const [playing, setPlaying] = useState(false);
  const [qr, setQr] = useState('');
  const timer = useRef<number | null>(null);

  const audienceUrl = `${window.location.origin}${window.location.pathname}#/shop/${id}`;
  useEffect(() => {
    QRCode.toDataURL(audienceUrl, { margin: 1, width: 220, color: { dark: '#0B2A1C', light: '#FFFFFF' } }).then(setQr).catch(() => setQr(''));
  }, [audienceUrl]);

  useEffect(() => {
    if (!playing) return;
    timer.current = window.setInterval(() => update((s) => simulateDay(s)), 650);
    return () => { if (timer.current) clearInterval(timer.current); };
  }, [playing, update]);

  if (!shop) return <div className="present loading">Loading…</div>;
  const s = shop.state;
  const p = s.persona;
  const avgClear = (() => {
    const c = s.draws.filter((d) => d.clearedDay !== null).map((d) => d.clearedDay! - d.day);
    return c.length ? Math.round(c.reduce((a, b) => a + b, 0) / c.length) : null;
  })();
  const previewLimit = computeLimit(s.digitalHistory, s.params, p.volatility);

  const reset = (pid: string) => {
    const per = personaById(pid);
    replace(createShop(per, s.params, Math.floor(Math.random() * 1e6)), `${per.name}'s shop`);
    setPlaying(false);
  };

  return (
    <div className="present">
      <header className="present-head">
        <Lockup ground="forest" size={26} />
        <span className="tag">Simulation with made-up figures. Not traction.</span>
        <span className="tag subtle">Saved: {backend === 'cloud' ? 'cloud (shared)' : 'this device only'}</span>
      </header>

      <div className="present-grid">
        <aside className="panel controls">
          <p className="h3">Shop</p>
          <div className="persona-list">
            {PERSONAS.map((x) => (
              <button key={x.id} className={`persona ${x.id === p.id ? 'on' : ''}`} onClick={() => reset(x.id)}>
                <strong>{x.name}</strong><span className="small">{x.business}</span>
              </button>
            ))}
          </div>

          <p className="h3">Shop's trading</p>
          <Slider label="Average daily sales" value={p.dailySales} min={5000} max={300000} step={2500} fmt={rwf}
            onChange={(v) => update((st) => { st.persona = { ...st.persona, dailySales: v }; })} />
          <Slider label="Paid by NiPay code" value={p.codeShare} min={0.1} max={1} step={0.05} fmt={(v) => `${Math.round(v * 100)}%`}
            onChange={(v) => update((st) => { st.persona = { ...st.persona, codeShare: v }; })} />
          <Slider label="How much sales swing" value={p.volatility} min={0} max={1} step={0.05} fmt={(v) => (v < 0.3 ? 'steady' : v < 0.6 ? 'medium' : 'unsteady')}
            onChange={(v) => update((st) => { st.persona = { ...st.persona, volatility: v }; })} />

          <p className="h3">Credit rules</p>
          <Slider label="Share of each sale that repays" value={s.params.repaymentSlice} min={0.05} max={0.25} step={0.01} fmt={(v) => `${Math.round(v * 100)}%`}
            hint="Decided: 10%" onChange={(v) => update((st) => { st.params = { ...st.params, repaymentSlice: v }; })} />
          <Slider label="Interest a month" value={s.params.monthlyRate} min={0.01} max={0.05} step={0.005} fmt={(v) => `${(v * 100).toFixed(1)}%`}
            hint="Decided: 5%, the BNR cap" onChange={(v) => update((st) => { st.params = { ...st.params, monthlyRate: v }; })} />
          <Slider label="Days of data before credit" value={s.params.waitDays} min={14} max={90} step={1} fmt={(v) => `${v} days`}
            hint="Decided: 60 days" onChange={(v) => update((st) => { st.params = { ...st.params, waitDays: v }; })} />
        </aside>

        <main className="stage">
          <div className="sim-buttons">
            <button className="btn primary" onClick={() => setPlaying((x) => !x)}>{playing ? 'Pause' : 'Play'}</button>
            {[1, 7, 30, 90].map((d) => (
              <button key={d} className="btn ghost" onClick={() => simulate(d)}>+{d} {d === 1 ? 'day' : 'days'}</button>
            ))}
            <button className="btn ghost" onClick={() => reset(p.id)}>Reset</button>
          </div>

          <div className="kpis">
            <div className="kpi"><span className="small muted">Day</span><strong>{s.day}</strong></div>
            <div className="kpi"><span className="small muted">Credit limit</span><strong>{s.eligible ? rwf(s.limit) : `opens day ${s.params.waitDays}`}</strong></div>
            <div className="kpi"><span className="small muted">Available now</span><strong className="leaf">{rwf(available(s))}</strong></div>
            <div className="kpi"><span className="small muted">Owed now</span><strong>{rwf(owed(s))}</strong></div>
            <div className="kpi"><span className="small muted">Total borrowed</span><strong>{rwf(s.totals.drawn)}</strong></div>
            <div className="kpi"><span className="small muted">Interest paid</span><strong>{rwf(s.totals.interestPaid)}</strong></div>
            <div className="kpi"><span className="small muted">Average days to repay</span><strong>{avgClear ?? '–'}</strong></div>
            <div className="kpi"><span className="small muted">Limit if reviewed today</span><strong>{rwf(previewLimit)}</strong></div>
          </div>

          <div className="panel flow-panel"><Flow state={s} /></div>
          <div className="panel"><Chart s={s} /></div>
        </main>

        <aside className="panel audience">
          <p className="h3">Audience: open on your phone</p>
          {qr && <img src={qr} alt="QR code for the shop app" className="qr" />}
          <p className="small break">{audienceUrl}</p>
          <p className="small muted">Phones show {p.name}'s shop app and follow this screen.</p>
          <div className="row gap8 wrap">
            <a className="btn ghost small-btn" href={`#/shop/${id}?p=${p.id}`} target="_blank" rel="noreferrer">Shop app</a>
            <a className="btn ghost small-btn" href={`#/ussd/${id}?p=${p.id}`} target="_blank" rel="noreferrer">USSD phone</a>
            <a className="btn ghost small-btn" href={`#/flow/${id}?p=${p.id}`} target="_blank" rel="noreferrer">Full-screen flow</a>
          </div>
          <p className="h3">Latest</p>
          <ul className="mini-log">
            {[...s.events].reverse().slice(0, 10).map((e) => (
              <li key={e.seq}><span className="muted">D{e.day}</span> {e.note}{e.amount > 0 ? ` · ${num(e.amount)}` : ''}</li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
}
