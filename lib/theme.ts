// Design tokens ported from the web UI (src/styles.css).
export const C = {
  bg: '#0a0a0a',
  fg: '#fafafa',
  primary: '#e50914',
  secondary: '#fafafa',
  secondaryFg: '#171717',
  muted: '#9b9b9b',
  accent: '#2a2a2a',
  border: '#2c2c2c',
  brand: '#ff7b83',
  popover: '#2f2f2f',
};
export const F = {
  display: 'BebasNeue_400Regular',
  regular: 'Archivo_400Regular',
  semi: 'Archivo_600SemiBold',
  bold: 'Archivo_800ExtraBold',
};
// Same 4 poster gradients as .poster-0..3 on the web.
export const POSTERS: readonly (readonly [string, string])[] = [
  ['#5f7c8f', '#161f2e'],
  ['#9c5a43', '#1f1219'],
  ['#2b8097', '#111f3a'],
  ['#a8346f', '#22123f'],
];
export const posterFor = (key: string | number) =>
  POSTERS[(typeof key === 'number' ? key : key.length) % POSTERS.length]!;
