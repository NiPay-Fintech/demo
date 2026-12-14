export const rwf = (n: number) => `RWF ${Math.round(n).toLocaleString('en-US')}`;
export const num = (n: number) => Math.round(n).toLocaleString('en-US');

export function payCode(id: string): string {
  // A stable 6-digit demo code from the shop id. Not a real NiPay code.
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 1_000_000;
  return String(100000 + (h % 900000));
}

export function go(path: string) {
  window.location.hash = path;
}
