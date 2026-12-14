// NiPay demo rules. These mirror the decisions in the NiPay Master Document
// (sections 3, 4 and 6b, December 2026). This is a DEMO simulation, not the
// credit engine: the real engine (Python) follows the NiPay Credit Algorithms doc.

export const RULES = {
  /** Interest: flat 5% a month, simple, on the outstanding amount (BNR cap, 2 Dec 2026). */
  monthlyRate: 0.05,
  /** Days in a month used for daily interest accrual. */
  daysPerMonth: 30,
  /** Share of every incoming code payment swept to repay restock credit. */
  repaymentSlice: 0.10,
  /** Days of NiPay data required before any credit is offered. */
  waitDays: 60,
  /** Target clean-down window for a new shop (days). */
  cleanDownDays: 90,
  /** A draw projected past this many days stops new draws. */
  maxClearDays: 120,
  /** Limit signal factors multiply the formula limit, never below this in total. */
  minSignalFactor: 0.6,
  /** Hardship cap: total interest on a draw never exceeds 12% of the amount drawn. */
  interestCap: 0.12,
} as const;

export type Rules = typeof RULES;
