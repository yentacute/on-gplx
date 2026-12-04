/**
 * App palette: 60-30-10: soft grey-white background, white cards, charcoal text; main color blue, accent amber for primary buttons and progress; red and green only mean wrong / right.
 * The Tailwind names in tailwind.config.js (primary, accent, danger, success) use the same values.
 */
export const COLORS = {
  primary: '#2563eb',
  primaryDark: '#1d4ed8',
  primaryLight: '#dbeafe',
  primarySoft: '#eff6ff',
  accent: '#f59e0b',
  accentDark: '#b45309',
  accentLight: '#fef3c7',
  danger: '#dc2626',
  dangerLight: '#fef2f2',
  success: '#16a34a',
  successLight: '#f0fdf4',
  ink: '#1e293b',
  text: '#334155',
  muted: '#64748b',
  faint: '#94a3b8',
  line: '#e2e8f0',
  lineStrong: '#cbd5e1',
  surface: '#ffffff',
  background: '#f8fafc',
} as const;
