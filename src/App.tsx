import { useEffect, useState } from 'react';
import { PERSONAS } from './engine/personas';
import { Lockup } from './components/Brand';
import { Flow } from './components/Flow';
import { ShopApp } from './screens/ShopApp';
import { Ussd } from './screens/Ussd';
import { Presenter } from './screens/Presenter';
import { useShop } from './useShop';
import { listShops, newShopId, backend, type SavedShop } from './store';
import type { Lang } from './i18n';
import { go } from './format';

// Routes (hash based, so the app works from any static host):
//   #/                     home
//   #/present/<id>?p=aline presenter panel (laptop)
//   #/shop/<id>            shop app (phone)
//   #/ussd/<id>            feature-phone USSD mock
//   #/flow/<id>            full-screen live scenario
function parse() {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const [path, query = ''] = raw.split('?');
  const parts = path.split('/').filter(Boolean);
  const q = new URLSearchParams(query);
  return { view: parts[0] ?? 'home', id: parts[1] ?? null, persona: q.get('p') ?? 'aline', name: q.get('n') ?? undefined };
}

function FlowScreen({ id, personaId }: { id: string; personaId: string }) {
  const { shop } = useShop(id, personaId, true);
  if (!shop) return null;
  return (
    <div className="flow-screen">
      <Lockup ground="forest" size={26} />
      <Flow state={shop.state} />
      <p className="muted-on-dark center">Simulation with made-up figures</p>
    </div>
  );
}

function Home() {
  const [shops, setShops] = useState<SavedShop[]>([]);
  const [name, setName] = useState('');
  useEffect(() => { listShops().then(setShops); }, []);

  return (
    <div className="home">
      <header className="home-head">
        <Lockup ground="forest" size={34} />
        <h1>Restock credit, repaid from sales.</h1>
        <p className="muted-on-dark">An interactive demo of how NiPay works for a Rwandan shop. All money and people here are made up.</p>
      </header>

      <section className="home-section">
        <h2>Present</h2>
        <p className="muted">Pick a shop. You get the control panel on your laptop and a QR code the audience can scan.</p>
        <div className="persona-grid">
          {PERSONAS.map((p) => (
            <button key={p.id} className="persona-card" onClick={() => go(`/present/${newShopId()}?p=${p.id}`)}>
              <strong>{p.name}</strong>
              <span>{p.business}</span>
              <span className="small muted">{p.location} · about RWF {p.dailySales.toLocaleString('en-US')} a day</span>
            </button>
          ))}
        </div>
      </section>

      <section className="home-section">
        <h2>Try it as a shopkeeper</h2>
        <p className="muted">Give your test shop a name, then use it like the real app.</p>
        <form className="row gap8" onSubmit={(e) => { e.preventDefault(); go(`/shop/${newShopId()}?p=aline&n=${encodeURIComponent(name)}`); }}>
          <input className="text-input grow" placeholder="Shop name, e.g. Mama Keza's shop" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} />
          <button className="btn primary" type="submit">Open shop</button>
        </form>
        <div className="row gap8 wrap" style={{ marginTop: 12 }}>
          <button className="btn ghost" onClick={() => go(`/ussd/${newShopId()}?p=aline`)}>Try the USSD version</button>
        </div>
      </section>

      {shops.length > 0 && (
        <section className="home-section">
          <h2>Saved shops</h2>
          <ul className="saved">
            {shops.map((s) => (
              <li key={s.id}>
                <span><strong>{s.label}</strong> <span className="small muted">day {s.state.day}</span></span>
                <span className="row gap8">
                  <a href={`#/shop/${s.id}`}>App</a>
                  <a href={`#/present/${s.id}`}>Present</a>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="small muted center">Saving to: {backend === 'cloud' ? 'NiPay demo cloud' : 'this device only'} · NiPay demo v0.1</p>
    </div>
  );
}

export default function App() {
  const [route, setRoute] = useState(parse);
  const [lang, setLang] = useState<Lang>(() => {
    try { return (localStorage.getItem('nipay-lang') as Lang) || 'en'; } catch { return 'en'; }
  });
  useEffect(() => {
    const on = () => setRoute(parse());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const changeLang = (l: Lang) => {
    setLang(l);
    try { localStorage.setItem('nipay-lang', l); } catch { /* ignore */ }
  };

  const { view, id, persona, name } = route;
  if (view === 'present' && id) return <Presenter key={id} id={id} personaId={persona} />;
  if (view === 'shop' && id) return <div className="phone-wrap"><ShopApp key={id} id={id} personaId={persona} label={name} lang={lang} setLang={changeLang} /></div>;
  if (view === 'ussd' && id) return <div className="phone-wrap light"><Ussd key={id} id={id} personaId={persona} /></div>;
  if (view === 'flow' && id) return <FlowScreen key={id} id={id} personaId={persona} />;
  return <Home />;
}
