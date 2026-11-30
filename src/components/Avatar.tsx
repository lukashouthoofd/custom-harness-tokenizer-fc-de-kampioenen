import { useState } from 'react';

/** Balthazar's avatar: the Boma portrait from public/boma/ if present, otherwise the gold "B" monogram. */
export function Avatar({ size = 52, className = '' }: { size?: number; className?: string }) {
  const [failed, setFailed] = useState(false);
  const style = { width: size, height: size };
  if (!failed) {
    return (
      <img
        src="/boma/balthazar.jpg"
        alt="Balthazar"
        style={style}
        onError={() => setFailed(true)}
        className={`shrink-0 rounded-full object-cover ring-1 ring-gold/60 ${className}`}
      />
    );
  }
  return (
    <div
      style={style}
      className={`flex shrink-0 items-center justify-center rounded-full bg-burgundy font-serif font-bold text-gold ${className}`}
      aria-label="Balthazar"
    >
      <span style={{ fontSize: size * 0.42 }}>B</span>
    </div>
  );
}
