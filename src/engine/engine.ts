import { RULES } from './rules';

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export interface Persona {
  id: string;
  name: string;
  business: string;
  location: string;
  /** Average total sales per day (RWF), cash and digital. */
  dailySales: number;
  /** Share of sales customers pay by NiPay code (0–1). */
  codeShare: number;
  /** How much daily sales swing (0 = steady, 1 = very unsteady). */
  volatility: number;
  /** The shop restocks every N days. */
  restockEvery: number;
  /** Share of sales spent buying stock (cost of goods). */
  restockShare: number;
  /** Share of digital takings the owner withdraws for the household each day. */
  withdrawShare: number;
}

export interface Draw {
  id: number;
  day: number;
  amount: number;
  principalLeft: number;
  interestLeft: number;
  interestCharged: number;
  clearedDay: number | null;
}

export type EventKind =
  | 'sale'
  | 'repayment'
  | 'withdrawal'
  | 'supplier'
  | 'draw'
  | 'cleared'
  | 'eligible'
  | 'limit'
  | 'paused'
  | 'resumed';

export interface LedgerEvent {
  seq: number;
  day: number;
  kind: EventKind;
  amount: number;
  note: string;
}

export interface DaySnapshot {
  day: number;
  digitalSales: number;
  wallet: number;
  owed: number;
  limit: number;
}

export interface Params {
  repaymentSlice: number;
  monthlyRate: number;
  waitDays: number;
  cleanDownDays: number;
}

export interface ShopState {
  persona: Persona;
  params: Params;
  day: number;
  seed: number;
  rngCalls: number;
  wallet: number;
  draws: Draw[];
  nextDrawId: number;
  limit: number;
  eligible: boolean;
  paused: boolean;
  /** Digital takings per day, most recent last (kept to 120 days). */
  digitalHistory: number[];
  /** Sales received today so far (from manual payments + simulated). */
  todayDigital: number;
  events: LedgerEvent[];
  eventSeq: number;
  snapshots: DaySnapshot[];
  totals: {
    digitalSales: number;
    repaid: number;
    interestPaid: number;
    drawn: number;
    supplierPaid: number;
  };
}

export const DEFAULT_PARAMS: Params = {
  repaymentSlice: RULES.repaymentSlice,
  monthlyRate: RULES.monthlyRate,
  waitDays: RULES.waitDays,
  cleanDownDays: RULES.cleanDownDays,
};

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const round = (n: number) => Math.round(n);
const roundDown5k = (n: number) => Math.max(0, Math.floor(n / 5000) * 5000);

/** Deterministic random number (mulberry32) so a demo replays the same way. */
function rand(state: ShopState): number {
  let t = (state.seed + 0x6d2b79f5 * (state.rngCalls + 1)) >>> 0;
  state.rngCalls += 1;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function log(state: ShopState, kind: EventKind, amount: number, note: string) {
  state.eventSeq += 1;
  state.events.push({ seq: state.eventSeq, day: state.day, kind, amount: round(amount), note });
  if (state.events.length > 400) state.events.splice(0, state.events.length - 400);
}

export function owed(state: ShopState): number {
  return state.draws.reduce((s, d) => s + d.principalLeft + d.interestLeft, 0);
}

export function principalOwed(state: ShopState): number {
  return state.draws.reduce((s, d) => s + d.principalLeft, 0);
}

export function available(state: ShopState): number {
  if (!state.eligible || state.paused) return 0;
  return Math.max(0, state.limit - principalOwed(state));
}

function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0;
  const s = [...values].sort((a, b) => a - b);
  const idx = Math.min(s.length - 1, Math.max(0, Math.floor(p * (s.length - 1))));
  return s[idx];
}

function average(values: number[]): number {
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
}

/* ------------------------------------------------------------------ */
/* Credit limit                                                        */
/* ------------------------------------------------------------------ */

/**
 * Demo limit formula. Size the limit so a full draw clears from the
 * repayment slice of *cautious* daily sales within the clean-down window,
 * after interest, then apply the steadiness factor (never below 0.60).
 */
export function computeLimit(history: number[], params: Params, volatility: number): number {
  const recent = history.slice(-60);
  if (recent.length === 0) return 0;
  const cautiousDaily = percentile(recent, 0.25);
  const repayPerDay = cautiousDaily * params.repaymentSlice;
  // Simple interest on a balance falling to zero ≈ half the window at the monthly rate.
  const interestLoad = 1 + params.monthlyRate * (params.cleanDownDays / 30) / 2;
  const formula = (repayPerDay * params.cleanDownDays) / interestLoad;
  const steadiness = Math.max(RULES.minSignalFactor, 1 - volatility * 0.5);
  return roundDown5k(formula * steadiness);
}

export function projectedClearDays(state: ShopState): number {
  const avgDaily = average(state.digitalHistory.slice(-30));
  const perDay = avgDaily * state.params.repaymentSlice;
  if (perDay <= 0) return Infinity;
  return owed(state) / perDay;
}

/* ------------------------------------------------------------------ */
/* Creating a shop                                                     */
/* ------------------------------------------------------------------ */

export function createShop(persona: Persona, params: Params = DEFAULT_PARAMS, seed = 7): ShopState {
  return {
    persona,
    params,
    day: 1,
    seed,
    rngCalls: 0,
    wallet: 0,
    draws: [],
    nextDrawId: 1,
    limit: 0,
    eligible: false,
    paused: false,
    digitalHistory: [],
    todayDigital: 0,
    events: [],
    eventSeq: 0,
    snapshots: [],
    totals: { digitalSales: 0, repaid: 0, interestPaid: 0, drawn: 0, supplierPaid: 0 },
  };
}

/* ------------------------------------------------------------------ */
/* Money movements                                                     */
/* ------------------------------------------------------------------ */

/** A customer pays the shop's pay code. The repayment slice is swept, oldest draw first. */
export function receivePayment(state: ShopState, amount: number, note = 'Customer paid by code'): number {
  amount = round(amount);
  if (amount <= 0) return 0;
  state.todayDigital += amount;
  state.totals.digitalSales += amount;
  let sweep = Math.min(round(amount * state.params.repaymentSlice), round(owed(state)));
  const swept = sweep;
  state.wallet += amount;
  log(state, 'sale', amount, note);

  // Oldest money first: interest then principal of the oldest open draw.
  for (const d of state.draws) {
    if (sweep <= 0) break;
    if (d.clearedDay !== null) continue;
    const payInterest = Math.min(sweep, d.interestLeft);
    d.interestLeft -= payInterest;
    state.totals.interestPaid += payInterest;
    sweep -= payInterest;
    const payPrincipal = Math.min(sweep, d.principalLeft);
    d.principalLeft -= payPrincipal;
    sweep -= payPrincipal;
    if (d.principalLeft <= 0.5 && d.interestLeft <= 0.5) {
      d.principalLeft = 0;
      d.interestLeft = 0;
      d.clearedDay = state.day;
      log(state, 'cleared', d.amount, `Draw #${d.id} fully repaid in ${state.day - d.day} days`);
    }
  }
  if (swept > 0) {
    state.wallet -= swept;
    state.totals.repaid += swept;
    log(state, 'repayment', swept, `${Math.round(state.params.repaymentSlice * 100)}% of this sale repaid restock credit`);
  }
  state.draws = state.draws.filter((d) => d.clearedDay === null || state.day - d.clearedDay < 120);
  return swept;
}

export interface PayResult {
  ok: boolean;
  fromWallet: number;
  fromCredit: number;
  reason?: string;
}

/** The shop pays a supplier. If the wallet is short, restock credit covers the gap instantly. */
export function paySupplier(state: ShopState, amount: number, note = 'Paid supplier for stock'): PayResult {
  amount = round(amount);
  if (amount <= 0) return { ok: false, fromWallet: 0, fromCredit: 0, reason: 'Amount must be above zero' };
  const fromWallet = Math.min(Math.max(0, state.wallet), amount);
  const gap = amount - fromWallet;
  if (gap > 0) {
    const avail = available(state);
    if (gap > avail) {
      const reason = !state.eligible
        ? `Restock credit opens after ${state.params.waitDays} days of NiPay sales`
        : state.paused
          ? 'New draws are paused until current credit is on track'
          : 'Not enough restock credit available';
      return { ok: false, fromWallet: 0, fromCredit: 0, reason };
    }
    state.draws.push({
      id: state.nextDrawId++,
      day: state.day,
      amount: gap,
      principalLeft: gap,
      interestLeft: 0,
      interestCharged: 0,
      clearedDay: null,
    });
    state.totals.drawn += gap;
    log(state, 'draw', gap, `Restock credit covered the gap (draw #${state.nextDrawId - 1})`);
  }
  state.wallet -= fromWallet;
  state.totals.supplierPaid += amount;
  log(state, 'supplier', amount, note);
  return { ok: true, fromWallet, fromCredit: gap };
}

export function withdraw(state: ShopState, amount: number, note = 'Cash out for the household') {
  amount = round(Math.min(amount, Math.max(0, state.wallet)));
  if (amount <= 0) return 0;
  state.wallet -= amount;
  log(state, 'withdrawal', amount, note);
  return amount;
}

/* ------------------------------------------------------------------ */
/* Closing a day                                                       */
/* ------------------------------------------------------------------ */

export function endDay(state: ShopState) {
  const p = state.params;
  // Daily simple interest on what is still owed, capped per draw.
  for (const d of state.draws) {
    if (d.clearedDay !== null || d.principalLeft <= 0) continue;
    const cap = d.amount * RULES.interestCap - d.interestCharged;
    const accrue = Math.max(0, Math.min(cap, (d.principalLeft * p.monthlyRate) / RULES.daysPerMonth));
    d.interestLeft += accrue;
    d.interestCharged += accrue;
  }

  state.digitalHistory.push(state.todayDigital);
  if (state.digitalHistory.length > 120) state.digitalHistory.shift();

  // Eligibility after the waiting period.
  if (!state.eligible && state.day >= p.waitDays) {
    state.eligible = true;
    log(state, 'eligible', 0, `${p.waitDays} days of sales on NiPay: restock credit is now open`);
  }

  // Limit review every 30 days once eligible (and on the day it opens).
  if (state.eligible && (state.day === p.waitDays || state.day % 30 === 0)) {
    const newLimit = computeLimit(state.digitalHistory, p, state.persona.volatility);
    if (newLimit !== state.limit) {
      log(state, 'limit', newLimit, `Limit set from cautious daily sales: RWF ${newLimit.toLocaleString('en-US')}`);
      state.limit = newLimit;
    }
  }

  // Stop new draws if current credit is projected to take too long.
  const clear = projectedClearDays(state);
  if (!state.paused && owed(state) > 0 && clear > RULES.maxClearDays) {
    state.paused = true;
    log(state, 'paused', 0, `Credit would take ${Math.round(clear)} days to clear, so new draws pause`);
  } else if (state.paused && clear <= p.cleanDownDays) {
    state.paused = false;
    log(state, 'resumed', 0, 'Back on track: new draws allowed again');
  }

  state.snapshots.push({
    day: state.day,
    digitalSales: state.todayDigital,
    wallet: round(state.wallet),
    owed: round(owed(state)),
    limit: state.limit,
  });
  if (state.snapshots.length > 400) state.snapshots.shift();

  state.todayDigital = 0;
  state.day += 1;
}

/* ------------------------------------------------------------------ */
/* Auto-simulation                                                     */
/* ------------------------------------------------------------------ */

/** One simulated trading day: code sales through the day, household cash-out, restock on schedule. */
export function simulateDay(state: ShopState) {
  const per = state.persona;
  // Sales swing around the average; a weekly rhythm adds realism.
  const weekday = state.day % 7;
  const rhythm = weekday === 6 ? 1.25 : weekday === 0 ? 0.8 : 1;
  const noise = 1 + (rand(state) * 2 - 1) * per.volatility * 0.6;
  const digital = Math.max(0, per.dailySales * per.codeShare * rhythm * noise);
  const payments = 3 + Math.floor(rand(state) * 4);
  for (let i = 0; i < payments; i++) {
    receivePayment(state, digital / payments, 'Customer paid by code');
  }
  withdraw(state, digital * per.withdrawShare);

  if (state.day % per.restockEvery === 0) {
    // Stock for the next cycle (the share paid by NiPay). Every 4th restock is a
    // bigger bulk buy (supplier discount, holiday stock), which is where credit helps.
    const cycle = Math.round(state.day / per.restockEvery);
    const bulk = cycle % 4 === 0 ? 1.6 : 1;
    const want = per.dailySales * per.codeShare * per.restockEvery * per.restockShare * bulk;
    const res = paySupplier(state, want, 'Restocked from supplier');
    if (!res.ok) {
      // Fall back to whatever the wallet can pay.
      const partial = Math.max(0, state.wallet);
      if (partial > 0) paySupplier(state, partial, 'Smaller restock (credit not available)');
    }
  }
  endDay(state);
}

export function simulateDays(state: ShopState, days: number) {
  for (let i = 0; i < days; i++) simulateDay(state);
}

export function clone(state: ShopState): ShopState {
  return structuredClone(state);
}
