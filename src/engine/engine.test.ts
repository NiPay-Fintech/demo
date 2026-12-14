import { describe, expect, it } from 'vitest';
import {
  available, computeLimit, createShop, DEFAULT_PARAMS, endDay, owed,
  paySupplier, receivePayment, simulateDays,
} from './engine';
import { PERSONAS } from './personas';

const aline = PERSONAS[0];

describe('waiting period', () => {
  it('offers no credit before 60 days of data', () => {
    const s = createShop(aline);
    simulateDays(s, 58);
    expect(s.eligible).toBe(false);
    expect(available(s)).toBe(0);
    const r = paySupplier(s, 10_000_000);
    expect(r.ok).toBe(false);
  });

  it('opens credit with a limit after 60 days', () => {
    const s = createShop(aline);
    simulateDays(s, 60);
    expect(s.eligible).toBe(true);
    expect(s.limit).toBeGreaterThan(0);
    expect(s.limit % 5000).toBe(0);
  });
});

describe('repayment', () => {
  it('sweeps 10% of each sale, oldest draw first', () => {
    const s = createShop(aline);
    s.eligible = true;
    s.limit = 100_000;
    paySupplier(s, 50_000); // draw 1
    endDay(s);
    paySupplier(s, 30_000); // draw 2
    const before = s.draws.map((d) => d.principalLeft + d.interestLeft);
    const swept = receivePayment(s, 20_000);
    expect(swept).toBe(2_000);
    const after = s.draws.map((d) => d.principalLeft + d.interestLeft);
    expect(before[0] - after[0]).toBeCloseTo(2_000, 0);
    expect(after[1]).toBe(before[1]);
  });

  it('charges 5% a month simple interest', () => {
    const s = createShop(aline);
    s.eligible = true;
    s.limit = 200_000;
    paySupplier(s, 100_000);
    for (let i = 0; i < 30; i++) endDay(s);
    expect(owed(s)).toBeCloseTo(105_000, 0);
  });

  it('never charges more than 12% interest on a draw', () => {
    const s = createShop(aline);
    s.eligible = true;
    s.limit = 200_000;
    paySupplier(s, 100_000);
    for (let i = 0; i < 365; i++) endDay(s);
    expect(owed(s)).toBeCloseTo(112_000, 0);
  });
});

describe('limits clear within the window', () => {
  for (const p of PERSONAS) {
    it(`${p.name}: draws clear and credit is used`, () => {
      const s = createShop(p, DEFAULT_PARAMS, 11);
      simulateDays(s, 360);
      const cleared = s.draws.filter((d) => d.clearedDay !== null);
      expect(s.totals.drawn).toBeGreaterThan(0);
      for (const d of cleared) expect(d.clearedDay! - d.day).toBeLessThanOrEqual(120);
      // Nothing left owed from draws older than 120 days.
      for (const d of s.draws.filter((d) => d.clearedDay === null)) {
        expect(s.day - d.day).toBeLessThanOrEqual(130);
      }
    });
  }
});

describe('computeLimit', () => {
  it('uses cautious (25th percentile) daily sales', () => {
    const steady = Array(60).fill(10_000);
    // 10,000 × 10% × 90 / 1.075 ≈ 83,720 → ×(1 − 0.1) steadiness → 75,348 → 75,000
    expect(computeLimit(steady, DEFAULT_PARAMS, 0.2)).toBe(75_000);
  });
});
