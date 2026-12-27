export const GLASS: React.CSSProperties = {
  background: 'rgba(255, 220, 235, 0.12)',
  backdropFilter: 'blur(12px)',
  border: '1px solid rgba(255, 200, 220, 0.28)',
  color: '#ffe3f1',
  cursor: 'pointer',
}

export const GLASS_PILL: React.CSSProperties = {
  ...GLASS,
  borderRadius: 40,
  padding: '8px 18px',
  fontFamily: 'var(--font-body)',
  fontSize: '0.82rem',
}
