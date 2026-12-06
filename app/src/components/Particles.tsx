import { useMemo } from 'react'

/**
 * Background pixel particles drifting up and fading in and out.
 * Decoration only (pointer-events: none).
 */
export function Particles({ count = 28 }: { count?: number }) {
  const particles = useMemo(
    () =>
      Array.from({ length: count }).map((_, i) => {
        const left = Math.random() * 100
        const top = Math.random() * 100
        const dur = 14 + Math.random() * 22
        const delay = -Math.random() * dur
        const size = Math.random() < 0.5 ? 2 : 3
        // colours come from CSS variables, so they follow the accent
        const hue = Math.random() < 0.5 ? 'var(--accent-light)' : 'var(--accent)'
        return { i, left, top, dur, delay, size, hue }
      }),
    [count],
  )

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
      {particles.map((p) => (
        <div
          key={p.i}
          className="ally-particle"
          style={{
            left: `${p.left}%`,
            top: `${p.top}%`,
            width: p.size,
            height: p.size,
            background: p.hue,
            boxShadow: `0 0 ${p.size * 3}px var(--accent-glow)`,
            animationDuration: `${p.dur}s`,
            animationDelay: `${p.delay}s`,
          }}
        />
      ))}
    </div>
  )
}
