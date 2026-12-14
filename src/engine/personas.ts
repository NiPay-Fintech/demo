import type { Persona } from './engine';

// Sample shops for the demo. Made-up people and figures (estimates), shaped on
// the "Aline" worked example and NISR income bands. Not real merchants.
export const PERSONAS: Persona[] = [
  {
    id: 'aline',
    name: 'Aline',
    business: 'Household shop (butike)',
    location: 'Kimironko, Kigali',
    dailySales: 20_500,
    codeShare: 0.7,
    volatility: 0.25,
    restockEvery: 7,
    restockShare: 0.75,
    withdrawShare: 0.2,
  },
  {
    id: 'jean',
    name: 'Jean Paul',
    business: 'Market stall, fresh produce',
    location: 'Nyabugogo Market',
    dailySales: 45_000,
    codeShare: 0.55,
    volatility: 0.45,
    restockEvery: 3,
    restockShare: 0.7,
    withdrawShare: 0.25,
  },
  {
    id: 'claudine',
    name: 'Claudine',
    business: 'Mini-alimentation',
    location: 'Remera, Kigali',
    dailySales: 110_000,
    codeShare: 0.8,
    volatility: 0.15,
    restockEvery: 10,
    restockShare: 0.78,
    withdrawShare: 0.15,
  },
  {
    id: 'eric',
    name: 'Eric',
    business: 'Phone airtime and accessories kiosk',
    location: 'Musanze town',
    dailySales: 32_000,
    codeShare: 0.6,
    volatility: 0.6,
    restockEvery: 5,
    restockShare: 0.82,
    withdrawShare: 0.2,
  },
];

export function personaById(id: string): Persona {
  return PERSONAS.find((p) => p.id === id) ?? PERSONAS[0];
}
