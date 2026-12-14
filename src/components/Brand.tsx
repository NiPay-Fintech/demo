// NiPay stroke mark (from the project's logo file), coloured by its ground.
export function Mark({ size = 28, color = 'currentColor' }: { size?: number; color?: string }) {
  return (
    <svg width={(size * 86) / 78} height={size} viewBox="8 12 86 78" aria-hidden="true">
      <path
        fill={color}
        transform="translate(81.75,21.75)"
        d="M0 0 C5.29 5.29 6.89 10.09 7.27 17.44 C7.14 33.1 -2.02 46.53 -12.75 57.25 C-15.95 59.62 -17.96 61.11 -21.88 61.81 C-24.75 61.25 -24.75 61.25 -27 59.12 C-30.8 52.88 -31.25 46.62 -31.81 39.5 C-31.97 37.61 -32.12 35.72 -32.29 33.83 C-32.35 33 -32.42 32.17 -32.48 31.31 C-32.64 29.19 -32.64 29.19 -33.75 27.25 C-34.32 28.72 -34.32 28.72 -34.9 30.22 C-36.3 33.86 -37.72 37.49 -39.14 41.13 C-39.75 42.7 -40.36 44.28 -40.97 45.85 C-41.84 48.12 -42.73 50.38 -43.61 52.64 C-43.88 53.34 -44.15 54.04 -44.43 54.77 C-45.83 58.32 -47.26 61.34 -49.75 64.25 C-48.5 50.9 -45.28 37.72 -40.69 25.12 C-40.45 24.47 -40.22 23.81 -39.98 23.14 C-38.56 19.45 -37.25 17.18 -33.75 15.25 C-31.69 15.19 -31.69 15.19 -29.75 16.25 C-27.27 20.5 -26.15 24.35 -25.36 29.18 C-25.04 31.11 -25.04 31.11 -24.71 33.09 C-24.49 34.43 -24.28 35.78 -24.06 37.12 C-23.84 38.49 -23.61 39.86 -23.38 41.23 C-22.83 44.57 -22.29 47.91 -21.75 51.25 C-21.09 51.25 -20.43 51.25 -19.75 51.25 C-10.96 41.32 -2.22 28.85 -2.55 15.17 C-2.88 12.04 -3.61 10.58 -5.75 8.25 C-13.84 3.14 -20.99 3.57 -30.06 5.38 C-48.57 10.07 -59.92 21.63 -69.75 37.25 C-70.75 35.25 -70.75 35.25 -70.29 33.29 C-64.3 17.47 -52.34 5.7 -37.2 -1.38 C-25.16 -6.18 -11.21 -7.13 0 0 Z"
      />
    </svg>
  );
}

/** Lockup: mark + "NiPay" wordmark, two colours. `ground` picks the colour rule. */
export function Lockup({ ground = 'forest', size = 26 }: { ground?: 'forest' | 'white' | 'lime'; size?: number }) {
  const c =
    ground === 'forest'
      ? { mark: 'var(--lime)', ni: 'var(--lime)', pay: '#fff' }
      : ground === 'white'
        ? { mark: 'var(--forest)', ni: 'var(--leaf)', pay: 'var(--forest)' }
        : { mark: 'var(--forest)', ni: 'var(--forest)', pay: 'var(--forest)' };
  return (
    <span className="lockup" style={{ fontSize: size * 0.72 }}>
      <Mark size={size} color={c.mark} />
      <span className="wordmark">
        <span style={{ color: c.ni }}>Ni</span>
        <span style={{ color: c.pay }}>Pay</span>
      </span>
    </span>
  );
}
