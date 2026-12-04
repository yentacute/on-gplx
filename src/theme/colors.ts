/**
 * App palette: one main color (teal) and one accent (amber); red and green only mean wrong / right.
 * The Tailwind names in tailwind.config.js (primary, accent, danger, success) use the same values.
 */
export const COLORS = {
  primary: '#0f766e',
  primaryDark: '#115e59',
  primaryLight: '#ccfbf1',
  primarySoft: '#f0fdfa',
  accent: '#f59e0b',
  accentDark: '#b45309',
  accentLight: '#fef3c7',
  danger: '#dc2626',
  dangerLight: '#fef2f2',
  success: '#16a34a',
  successLight: '#f0fdf4',
  ink: '#0f172a',
  text: '#334155',
  muted: '#64748b',
  faint: '#94a3b8',
  line: '#e2e8f0',
  lineStrong: '#cbd5e1',
  surface: '#ffffff',
  background: '#f1f5f9',
} as const;
