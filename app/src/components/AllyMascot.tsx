import { useId } from 'react'

export type AllyMood = 'calm' | 'listening' | 'thinking' | 'speaking' | 'sleeping'

interface AllyMascotProps {
  size?: number
  mood?: AllyMood
  className?: string
}

/**
 * Ally's pixel-art avatar: blue hood, cream face, little paws.
 * 14×14 grid with a 2-pixel outline on the hood. Pure SVG rects, no curves.
 *
 * The body and hood are always drawn; eyes, nose and mouth are separate
 * layers that change with the mood.
 *
 * mood → what it looks like:
 *   calm      — dot eyes, slow bob, blinks every ~4.5 s
 *   listening — head tilts side to side, eyes wide
 *   thinking  — eyes look up, gentle sway
 *   speaking  — mouth open, faster bob
 *   sleeping  — eyes closed "_ _", no bob, a small "Z" above
 */
export function AllyMascot({ size = 64, mood = 'calm', className = '' }: AllyMascotProps) {
  useId()

  const COLOR = {
    outline: '#0a1d3a',
    hood: '#3a8ff5',
    hoodShade: '#1f5fb8',
    cream: '#f4e4c1',
    creamShade: '#d8c69b',
    eye: '#0a1d3a',
    nose: '#0a1d3a',
    mouth: '#7a3a2a',
    cheek: '#f5b0a8',
  }

  const moodClass =
    mood === 'thinking'  ? 'ally-px-mood-think'
    : mood === 'speaking'  ? 'ally-px-mood-speak'
    : mood === 'listening' ? 'ally-px-mood-listen'
    : mood === 'sleeping'  ? 'ally-px-mood-sleep'
    : 'ally-px-mood-calm'

  // eyes per mood
  const eyes =
    mood === 'sleeping' ? EYES_CLOSED
    : mood === 'thinking' ? EYES_UP
    : mood === 'listening' ? EYES_RIGHT
    : EYES_OPEN

  const showMouth = mood === 'speaking'

  return (
    <div
      className={`relative ${className}`}
      style={{ width: size, height: size, imageRendering: 'pixelated' as const }}
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        xmlns="http://www.w3.org/2000/svg"
        shapeRendering="crispEdges"
        className={`w-full h-full ${moodClass} drop-shadow-[0_3px_0_rgba(36,97,194,0.55)]`}
        aria-label="Ally"
      >
        <g className="ally-px-body">
          <SpritePixels rows={SPRITE} palette={{
            O: COLOR.outline,
            B: COLOR.hood,
            D: COLOR.hoodShade,
            C: COLOR.cream,
            S: COLOR.creamShade,
            L: COLOR.cream,
          }} />

          {/* cheeks */}
          <rect x={3} y={8} width={1} height={1} fill={COLOR.cheek} opacity={0.7} />
          <rect x={10} y={8} width={1} height={1} fill={COLOR.cheek} opacity={0.7} />

          {/* nose */}
          {NOSE_PIXELS.map(([x, y], i) => (
            <rect key={`n${i}`} x={x} y={y} width={1} height={1} fill={COLOR.nose} />
          ))}

          {/* mouth, only while speaking */}
          {showMouth && MOUTH_PIXELS.map(([x, y], i) => (
            <rect key={`m${i}`} x={x} y={y} width={1} height={1} fill={COLOR.mouth} />
          ))}

          {/* eyes */}
          <g className="ally-px-eyes">
            {eyes.map(([x, y], i) => (
              <rect key={`e${i}`} x={x} y={y} width={1} height={1} fill={COLOR.eye} />
            ))}
          </g>

          {/* paws: separate layer for gestures */}
          {ARM_R_PIXELS.map(([x, y], i) => (
            <rect key={`ar${i}`} x={x} y={y} width={1} height={1} fill={COLOR.cream} className={i === 0 ? 'ally-px-arm-r' : ''} />
          ))}
        </g>

        {/* sleeping: a small "Z" above the hood */}
        {mood === 'sleeping' && (
          <g className="ally-px-zzz">
            <rect x={12} y={1} width={1} height={1} fill={COLOR.outline} />
            <rect x={13} y={2} width={1} height={1} fill={COLOR.outline} />
            <rect x={12} y={3} width={1} height={1} fill={COLOR.outline} />
            <rect x={11} y={3} width={1} height={1} fill={COLOR.outline} />
            <rect x={13} y={3} width={1} height={1} fill={COLOR.outline} />
          </g>
        )}
      </svg>
    </div>
  )
}

function SpritePixels({
  rows,
  palette,
}: {
  rows: string[]
  palette: Record<string, string>
}) {
  const cells: React.ReactNode[] = []
  for (let y = 0; y < rows.length; y++) {
    for (let x = 0; x < rows[y].length; x++) {
      const ch = rows[y][x]
      const fill = palette[ch]
      if (!fill) continue
      cells.push(<rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={fill} />)
    }
  }
  return <>{cells}</>
}

// ─── Sprite grid 14 × 14 ─────────────────────────────────────────────
const W = 14
const H = 14

// O=outline, B=hood, D=hood shade, C=cream face, S=cream shade, L=cream limbs
const SPRITE = [
  '.....OOOO.....',  // 0  top of the hood
  '...OOBBBBOO...',  // 1
  '..OBBBBBBBBO..',  // 2
  '.OBBBBBBBBBBO.',  // 3
  'OBBCCCCCCCCBBO',  // 4  face starts
  'OBCCCCCCCCCCBO',  // 5
  'OBCCCCCCCCCCBO',  // 6  ← eyes drawn over
  'OBCCCCCCCCCCBO',  // 7
  'OBCCCCCCCCCCBO',  // 8  ← cheeks (3,8) (10,8); nose drawn over (6,8)(7,8)
  'OBBCCCCCCCCBBO',  // 9
  '.OBBBBBBBBBBO.',  // 10
  '..ODBBBBBBDO..',  // 11 hood shadow
  '.OLLO....OLLO.',  // 12 paws
  '..OO......OO..',  // 13
]

// dot eyes (calm, default)
const EYES_OPEN: Array<[number, number]> = [
  [4, 6], [5, 6],
  [8, 6], [9, 6],
]

// closed eyes (sleep): horizontal slits one row lower
const EYES_CLOSED: Array<[number, number]> = [
  [3, 7], [4, 7], [5, 7],
  [8, 7], [9, 7], [10, 7],
]

// eyes looking up (thinking)
const EYES_UP: Array<[number, number]> = [
  [4, 5], [5, 5],
  [8, 5], [9, 5],
]

// eyes looking right (listening)
const EYES_RIGHT: Array<[number, number]> = [
  [5, 6], [6, 6],
  [9, 6], [10, 6],
]

// nose
const NOSE_PIXELS: Array<[number, number]> = [
  [6, 8], [7, 8],
]

// open mouth (speaking)
const MOUTH_PIXELS: Array<[number, number]> = [
  [6, 9], [7, 9],
]

// right paw for the wave animation
const ARM_R_PIXELS: Array<[number, number]> = []
