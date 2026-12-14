import { useState } from 'react';
import { available, owed, principalOwed } from '../engine/engine';
import { Lockup } from '../components/Brand';
import { t, type Lang } from '../i18n';
import { num, payCode, rwf } from '../format';
import { useShop } from '../useShop';

type Sheet = null | 'receive' | 'pay' | 'received';

export function ShopApp({ id, personaId, label, lang, setLang }: { id: string; personaId: string; label?: string; lang: Lang; setLang: (l: Lang) => void }) {
  const { shop, receive, pay, nextDay, simulate, lastPay, clearLastPay } = useShop(id, personaId, true, label);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [amount, setAmount] = useState('');
  const [lastIn, setLastIn] = useState(0);

  if (!shop) return <div className="phone loading">…</div>;
  const s = shop.state;
  const avail = available(s);
  const used = principalOwed(s);
  const totalOwed = owed(s);
  const waitLeft = Math.max(0, s.params.waitDays - s.day + 1);
  const amt = Number(amount.replace(/[^0-9]/g, '')) || 0;

  const openDraws = s.draws.filter((d) => d.clearedDay === null);

  return (
    <div className="phone">
      <div className="demo-banner">{t(lang, 'demoBanner')}</div>
      <header className="shop-head">
        <div className="row between">
          <Lockup ground="forest" size={22} />
          <div className="row gap8">
            <span className="day-chip">{t(lang, 'day')} {s.day}</span>
            <button className="lang" onClick={() => setLang(lang === 'en' ? 'rw' : 'en')} aria-label="Change language">
              {lang === 'en' ? 'RW' : 'EN'}
            </button>
          </div>
        </div>
        <p className="muted-on-dark">{shop.label} · {s.persona.location}</p>
        <p className="label-on-dark">{t(lang, 'balance')}</p>
        <p className="big-amount">{rwf(Math.max(0, s.wallet))}</p>
      </header>

      <section className="credit-card">
        {s.eligible ? (
          <>
            <p className="label">{t(lang, 'restockCredit')}</p>
            <p className="credit-amount">{rwf(avail)}</p>
            <div className="bar" aria-label="Limit used">
              <div className="bar-fill" style={{ width: `${s.limit ? Math.min(100, (used / s.limit) * 100) : 0}%` }} />
            </div>
            <p className="small">
              {t(lang, 'limit')} {rwf(s.limit)} · {t(lang, 'outstanding')} {rwf(totalOwed)}
            </p>
            {s.paused && <p className="small strong">{t(lang, 'paused')}</p>}
          </>
        ) : (
          <>
            <p className="label">{t(lang, 'restockCredit')}</p>
            <p className="small">{t(lang, 'waiting', { n: s.params.waitDays })}</p>
            <div className="bar"><div className="bar-fill" style={{ width: `${((s.day - 1) / s.params.waitDays) * 100}%` }} /></div>
            <div className="row between">
              <p className="small strong">{t(lang, 'daysLeft', { n: waitLeft })}</p>
              <button className="chip" onClick={() => simulate(waitLeft)}>{t(lang, 'skipAhead')}</button>
            </div>
          </>
        )}
      </section>

      <section className="paycode">
        <p className="label-dark">{t(lang, 'payCode')}</p>
        <p className="code">{payCode(shop.id)}</p>
        <p className="small muted">{t(lang, 'payHere')}</p>
      </section>

      <div className="actions">
        <button className="btn primary" onClick={() => { setAmount(''); setSheet('receive'); }}>{t(lang, 'receive')}</button>
        <button className="btn primary" onClick={() => { setAmount(''); clearLastPay(); setSheet('pay'); }}>{t(lang, 'paySupplier')}</button>
        <button className="btn ghost" onClick={nextDay}>{t(lang, 'nextDay')}</button>
        <button className="btn ghost" onClick={() => simulate(7)}>{t(lang, 'week')}</button>
      </div>

      {openDraws.length > 0 && (
        <section className="draws">
          <p className="label-dark">{t(lang, 'repaidFromSales', { p: Math.round(s.params.repaymentSlice * 100) })}</p>
          {openDraws.map((d) => {
            const left = d.principalLeft + d.interestLeft;
            const paid = Math.max(0, d.amount + d.interestCharged - left);
            const pct = Math.min(100, (paid / (d.amount + d.interestCharged)) * 100);
            return (
              <div key={d.id} className="draw">
                <div className="row between small">
                  <span>#{d.id} · {t(lang, 'day')} {d.day} · {rwf(d.amount)}</span>
                  <span className="strong">{num(left)} left</span>
                </div>
                <div className="bar thin"><div className="bar-fill leaf" style={{ width: `${pct}%` }} /></div>
              </div>
            );
          })}
        </section>
      )}

      <section className="activity">
        <p className="label-dark">{t(lang, 'activity')}</p>
        <ul>
          {[...s.events].reverse().slice(0, 25).map((e, i) => (
            <li key={i} className={`ev ev-${e.kind}`}>
              <span className="ev-day">{t(lang, 'day')} {e.day}</span>
              <span className="ev-note">{e.note}</span>
              {e.amount > 0 && <span className="ev-amt">{num(e.amount)}</span>}
            </li>
          ))}
        </ul>
      </section>

      {sheet && sheet !== 'received' && (
        <div className="sheet-back" onClick={() => setSheet(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog">
            <p className="h2">{sheet === 'receive' ? t(lang, 'receive') : t(lang, 'paySupplier')}</p>
            <label className="label-dark" htmlFor="amt">{t(lang, 'amount')}</label>
            <input
              id="amt"
              className="amount-input"
              inputMode="numeric"
              autoFocus
              value={amount ? num(amt) : ''}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
            />
            <div className="chips">
              {(sheet === 'receive' ? [1000, 2500, 5000, 10000] : [20000, 50000, 100000, 200000]).map((v) => (
                <button key={v} className="chip" onClick={() => setAmount(String(v))}>{num(v)}</button>
              ))}
            </div>
            {sheet === 'pay' && lastPay && !lastPay.ok && <p className="error">{lastPay.reason}</p>}
            {sheet === 'pay' && lastPay?.ok && (
              <p className="ok">
                {lastPay.fromCredit > 0 ? t(lang, 'coveredByCredit', { n: num(lastPay.fromCredit) }) : '✓'}
              </p>
            )}
            <div className="row gap8">
              <button className="btn ghost" onClick={() => setSheet(null)}>{t(lang, 'cancel')}</button>
              <button
                className="btn primary grow"
                disabled={amt <= 0}
                onClick={() => {
                  if (sheet === 'receive') {
                    receive(amt);
                    setLastIn(amt);
                    setSheet('received');
                    setTimeout(() => setSheet(null), 1800);
                  } else {
                    pay(amt);
                  }
                }}
              >
                {t(lang, 'confirm')}
              </button>
            </div>
          </div>
        </div>
      )}

      {sheet === 'received' && (
        <div className="received" onClick={() => setSheet(null)}>
          <Lockup ground="lime" size={30} />
          <p className="h1">{t(lang, 'paymentReceived')}</p>
          <p className="big-amount dark">{rwf(lastIn)}</p>
          <p>{t(lang, 'thanks')}</p>
        </div>
      )}
    </div>
  );
}
