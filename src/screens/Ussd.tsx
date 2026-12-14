import { useState } from 'react';
import { available, owed } from '../engine/engine';
import { num, payCode } from '../format';
import { useShop } from '../useShop';

// A feature-phone USSD session, as a shopkeeper without a smartphone would see it.
// The dial code is a placeholder: NiPay has no USSD code yet.

type Screen = 'dial' | 'menu' | 'balance' | 'credit' | 'payCode' | 'payAmount' | 'payPin' | 'payDone' | 'statement' | 'end';

export function Ussd({ id, personaId }: { id: string; personaId: string }) {
  const { shop, pay, lastPay } = useShop(id, personaId, true);
  const [screen, setScreen] = useState<Screen>('dial');
  const [input, setInput] = useState('');
  const [supplier, setSupplier] = useState('');
  const [payAmt, setPayAmt] = useState(0);

  if (!shop) return <div className="feature-phone">…</div>;
  const s = shop.state;

  const text: Record<Screen, string> = {
    dial: 'Dial *000# (demo code)',
    menu: `NiPay\n1. Balance\n2. Restock credit\n3. Pay supplier\n4. Last 3 payments\n0. Exit`,
    balance: `Balance: RWF ${num(Math.max(0, s.wallet))}\nPay code: ${payCode(shop.id)}\n\n0. Back`,
    credit: s.eligible
      ? `Restock credit\nAvailable: RWF ${num(available(s))}\nLimit: RWF ${num(s.limit)}\nTo repay: RWF ${num(owed(s))}\n${Math.round(s.params.repaymentSlice * 100)}% of each sale repays it.\n0. Back`
      : `Restock credit opens after ${s.params.waitDays} days of sales.\nDays left: ${Math.max(0, s.params.waitDays - s.day + 1)}\n0. Back`,
    payCode: 'Enter supplier pay code:',
    payAmount: `Supplier ${supplier}\nEnter amount (RWF):`,
    payPin: `Pay RWF ${num(payAmt)} to ${supplier}?\nEnter PIN to confirm\n(demo: any 4 digits)`,
    payDone: `${lastPay?.ok ? `Paid RWF ${num(payAmt)} to ${supplier}.${lastPay.fromCredit > 0 ? `\nRestock credit covered RWF ${num(lastPay.fromCredit)}.` : ''}` : `Payment failed.\n${lastPay?.reason ?? ''}`}\n\n0. Main menu`,
    statement: s.events
      .filter((e) => ['sale', 'supplier', 'repayment'].includes(e.kind))
      .slice(-3)
      .reverse()
      .map((e) => `D${e.day} ${e.kind === 'sale' ? '+' : '-'}${num(e.amount)}`)
      .join('\n') + '\n\n0. Back',
    end: 'Murakoze. Thank you.',
  };

  function send() {
    const v = input.trim();
    setInput('');
    switch (screen) {
      case 'dial':
        setScreen('menu');
        break;
      case 'menu':
        setScreen(v === '1' ? 'balance' : v === '2' ? 'credit' : v === '3' ? 'payCode' : v === '4' ? 'statement' : v === '0' ? 'end' : 'menu');
        break;
      case 'payCode':
        if (/^\d{4,8}$/.test(v)) {
          setSupplier(v);
          setScreen('payAmount');
        }
        break;
      case 'payAmount': {
        const n = Number(v);
        if (n > 0) {
          setPayAmt(n);
          setScreen('payPin');
        }
        break;
      }
      case 'payPin': {
        if (!/^\d{4}$/.test(v)) break;
        // The PIN is never stored or checked: this is a demo.
        pay(payAmt);
        setScreen('payDone');
        break;
      }
      case 'end':
        setScreen('dial');
        break;
      default:
        setScreen('menu');
    }
  }

  const needsInput = screen !== 'end';

  return (
    <div className="feature-phone">
      <div className="fp-screen">
        <pre>{text[screen]}</pre>
        {needsInput && (
          <input
            className="fp-input"
            value={input}
            inputMode="numeric"
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && send()}
            aria-label="USSD reply"
            type={screen === 'payPin' ? 'password' : 'text'}
          />
        )}
      </div>
      <div className="fp-keys">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((k) => (
          <button key={k} className="fp-key" onClick={() => setInput((x) => x + k)}>{k}</button>
        ))}
        <button className="fp-key wide clear" onClick={() => setInput((x) => x.slice(0, -1))}>Clear</button>
        <button className="fp-key wide send" onClick={send}>{screen === 'dial' ? 'Call' : 'Send'}</button>
      </div>
      <p className="small muted center">Demo USSD. Placeholder dial code; no real network.</p>
    </div>
  );
}
