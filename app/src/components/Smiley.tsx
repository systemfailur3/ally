/**
 * Pixel smiley with moods.
 * 16×16 grid drawn with SVG rects: no sprite sheets, no image files.
 *
 * The mood sets the eyes and the mouth:
 *   calm      — dot eyes, soft smile
 *   listening — dot eyes, "O" mouth
 *   thinking  — eyes up, flat mouth
 *   speaking  — dot eyes, open rectangular mouth
 *   sleeping  — closed eyes "──", a "Z" above
 *   happy     — "^^" eyes, wide smile
 *   sad       — mouth curves down
 */

export type SmileyMood =
  | 'calm' | 'listening' | 'thinking' | 'speaking' | 'sleeping' | 'happy' | 'sad'

interface Props {
  mood?: SmileyMood
  size?: number      // CSS pixels
  color?: string     // body fill
  className?: string
  flip?: boolean
}

const W = 16
const H = 16

// 14×14 circle silhouette with outline
const BODY_OUTLINE = `
. . . . X X X X X X . . . . . .
. . X X . . . . . . X X . . . .
. X . . . . . . . . . . X . . .
. X . . . . . . . . . . X . . .
X . . . . . . . . . . . . X . .
X . . . . . . . . . . . . X . .
X . . . . . . . . . . . . X . .
X . . . . . . . . . . . . X . .
X . . . . . . . . . . . . X . .
X . . . . . . . . . . . . X . .
. X . . . . . . . . . . X . . .
. X . . . . . . . . . . X . . .
. . X X . . . . . . X X . . . .
. . . . X X X X X X . . . . . .
. . . . . . . . . . . . . . . .
. . . . . . . . . . . . . . . .
`

const BODY_FILL = `
. . . . X X X X X X . . . . . .
. . X X F F F F F F X X . . . .
. X F F F F F F F F F F X . . .
. X F F F F F F F F F F X . . .
X F F F F F F F F F F F F X . .
X F F F F F F F F F F F F X . .
X F F F F F F F F F F F F X . .
X F F F F F F F F F F F F X . .
X F F F F F F F F F F F F X . .
X F F F F F F F F F F F F X . .
. X F F F F F F F F F F X . . .
. X F F F F F F F F F F X . . .
. . X X F F F F F F X X . . . .
. . . . X X X X X X . . . . . .
. . . . . . . . . . . . . . . .
. . . . . . . . . . . . . . . .
`

function parseGrid(s: string): boolean[][] {
  return s.trim().split('\n').map((row) =>
    row.trim().split(/\s+/).map((c) => c !== '.')
  )
}

const OUTLINE = parseGrid(BODY_OUTLINE)
const FILL = parseGrid(BODY_FILL)

// face features per mood, as [x, y] cells
const FACE: Record<SmileyMood, {
  eyes: Array<[number, number]>
  mouth: Array<[number, number]>
  extras?: Array<[number, number, string]>
}> = {
  calm: {
    eyes: [[5, 7], [10, 7]],
    mouth: [[6, 10], [7, 11], [8, 11], [9, 10]],
  },
  listening: {
    eyes: [[5, 7], [10, 7]],
    mouth: [[7, 11], [8, 11]],
  },
  thinking: {
    eyes: [[5, 6], [10, 6]], // looking up
    mouth: [[6, 11], [7, 11], [8, 11], [9, 11]],
  },
  speaking: {
    eyes: [[5, 7], [10, 7]],
    mouth: [[6, 10], [7, 10], [8, 10], [9, 10], [6, 11], [9, 11], [7, 12], [8, 12]],
  },
  sleeping: {
    eyes: [[4, 8], [5, 8], [6, 8], [9, 8], [10, 8], [11, 8]], // closed ─ ─
    mouth: [[7, 11], [8, 11]],
    extras: [[12, 2, '#1747a8'], [13, 3, '#1747a8'], [12, 4, '#1747a8']],
  },
  happy: {
    // ^ ^ eyes
    eyes: [[4, 8], [6, 8], [5, 7], [9, 8], [11, 8], [10, 7]],
    mouth: [[5, 10], [6, 11], [7, 11], [8, 11], [9, 11], [10, 10]],
  },
  sad: {
    eyes: [[5, 7], [10, 7]],
    mouth: [[6, 12], [7, 11], [8, 11], [9, 12]],
  },
}

export function Smiley({ mood = 'calm', size = 56, color, className = '', flip = false }: Props) {
  // without an explicit colour, use the accent CSS variable
  const resolvedColor = color ?? 'var(--accent)'
  const face = FACE[mood]
  return (
    <div
      className={`relative ${className} ally-breath${flip ? '-flip' : ''}`}
      style={{ width: size, height: size, transform: flip && false ? 'scaleX(-1)' : undefined }}
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        shapeRendering="crispEdges"
        xmlns="http://www.w3.org/2000/svg"
        style={{
          width: '100%',
          height: '100%',
          imageRendering: 'pixelated',
          filter: 'drop-shadow(0 2px 0 var(--accent-glow))',
        }}
      >
        {/* fill */}
        {FILL.map((row, y) =>
          row.map((on, x) => on && (
            <rect key={`f-${x}-${y}`} x={x} y={y} width={1} height={1} fill={resolvedColor} />
          )),
        )}
        {/* outline */}
        {OUTLINE.map((row, y) =>
          row.map((on, x) => on && (
            <rect key={`o-${x}-${y}`} x={x} y={y} width={1} height={1} fill="#0a1d3a" />
          )),
        )}
        {/* eyes */}
        {face.eyes.map(([x, y], i) => (
          <rect key={`e-${i}`} x={x} y={y} width={1} height={1} fill="#0a1d3a" />
        ))}
        {/* mouth */}
        {face.mouth.map(([x, y], i) => (
          <rect key={`m-${i}`} x={x} y={y} width={1} height={1} fill="#0a1d3a" />
        ))}
        {/* extras (Z while sleeping) */}
        {face.extras?.map(([x, y, c], i) => (
          <rect key={`x-${i}`} x={x} y={y} width={1} height={1} fill={c} />
        ))}
      </svg>
    </div>
  )
}
