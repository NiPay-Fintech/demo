// English and Kinyarwanda labels. The Kinyarwanda is a DRAFT that a native
// speaker must check and test with traders before anyone outside the team sees it.
export type Lang = 'en' | 'rw';

const T = {
  balance: { en: 'Wallet balance', rw: 'Amafaranga ari kuri konti' },
  restockCredit: { en: 'Restock credit available', rw: 'Inguzanyo yo kurangura ihari' },
  limit: { en: 'Limit', rw: 'Igipimo' },
  outstanding: { en: 'Restock credit in use', rw: 'Inguzanyo urimo kwishyura' },
  payCode: { en: 'Your pay code', rw: 'Kode yawe yo kwishyurirwaho' },
  payHere: { en: 'Pay with MoMo, Airtel or any bank', rw: 'Ishyura ukoresheje MoMo, Airtel cyangwa banki' },
  receive: { en: 'Customer pays', rw: 'Umukiriya yishyuye' },
  paySupplier: { en: 'Pay supplier', rw: 'Kwishyura uwo uranguraho' },
  nextDay: { en: 'Next day', rw: 'Umunsi ukurikira' },
  week: { en: '+7 days', rw: '+ iminsi 7' },
  activity: { en: 'Activity', rw: 'Ibyakozwe' },
  day: { en: 'Day', rw: 'Umunsi' },
  waiting: { en: 'Restock credit opens after {n} days of sales on NiPay', rw: 'Inguzanyo izafunguka nyuma y\'iminsi {n} ucuruza ukoresheje NiPay' },
  daysLeft: { en: '{n} days to go', rw: 'Hasigaye iminsi {n}' },
  paymentReceived: { en: 'Payment received', rw: 'Wishyuwe' },
  thanks: { en: 'Thank you', rw: 'Murakoze' },
  amount: { en: 'Amount (RWF)', rw: 'Amafaranga (RWF)' },
  confirm: { en: 'Confirm payment', rw: 'Emeza kwishyura' },
  cancel: { en: 'Cancel', rw: 'Hagarika' },
  coveredByCredit: { en: 'Restock credit covered RWF {n}', rw: 'Inguzanyo yishyuye RWF {n}' },
  repaidFromSales: { en: '{p}% of every sale repays it automatically', rw: '{p}% ya buri gicuruzwa yishyura inguzanyo ubwayo' },
  paused: { en: 'New draws are paused while you catch up', rw: 'Inguzanyo nshya ihagaritswe by\'agateganyo' },
  skipAhead: { en: 'Skip ahead (demo)', rw: 'Simbuka iminsi (igerageza)' },
  demoBanner: { en: 'Demo with made-up money. Not a real account.', rw: 'Igerageza. Amafaranga si ayukuri.' },
} satisfies Record<string, Record<Lang, string>>;

export type Key = keyof typeof T;

export function t(lang: Lang, key: Key, vars: Record<string, string | number> = {}): string {
  let s: string = T[key][lang];
  for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v));
  return s;
}
