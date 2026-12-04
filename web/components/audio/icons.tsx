/**
 * 语音相关图标（内联 SVG，无额外依赖、随文字颜色变化）。
 */

export function SpeakerIcon({ muted = false }: { muted?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M11 5 6.5 8.6H3.5v6.8h3L11 19z" />
      {muted ? (
        <path d="M16 9.5l4.5 4.5M20.5 9.5 16 14" />
      ) : (
        <path d="M15.2 8.8a4.6 4.6 0 0 1 0 6.4M18 6.2a8.4 8.4 0 0 1 0 11.6" />
      )}
    </svg>
  );
}

export function CallIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 12h2.2M8.5 7.4c1.6 1.5 1.6 7.7 0 9.2M13 4.6c2.8 2.1 2.8 12.7 0 14.8M17.6 8.2c1.6 1.4 1.6 6.2 0 7.6" />
    </svg>
  );
}

export function StopIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
      <rect x="6" y="6" width="12" height="12" rx="2.5" />
    </svg>
  );
}

export function SoundOnIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 9.5h3L11 6v12l-4-3.5H4z" />
      <path d="M14.5 9a4 4 0 0 1 0 6M17.5 6.5a8 8 0 0 1 0 11" />
    </svg>
  );
}

export function SoundOffIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 9.5h3L11 6v12l-4-3.5H4z" />
      <path d="M15 9.8l5 4.4M20 9.8l-5 4.4" />
    </svg>
  );
}