/** Inline pixel-art SVG icons on a 12×12 grid, crispEdges. */
import type { CSSProperties } from 'react'

type IconProps = {
  size?: number
  className?: string
}

const pxStyle = (size: number): CSSProperties => ({
  width: size,
  height: size,
  imageRendering: 'pixelated' as const,
})

const Px = (props: IconProps & { children: React.ReactNode; viewBox?: string }) => (
  <svg
    viewBox={props.viewBox ?? '0 0 12 12'}
    shapeRendering="crispEdges"
    xmlns="http://www.w3.org/2000/svg"
    style={pxStyle(props.size ?? 16)}
    className={props.className ?? ''}
    fill="currentColor"
  >
    {props.children}
  </svg>
)

export const ChatIcon = (p: IconProps) => (
  <Px {...p}>
    <rect x="1" y="2" width="10" height="6" />
    <rect x="2" y="8" width="2" height="1" />
    <rect x="3" y="9" width="1" height="1" />
  </Px>
)
export const MicIcon = (p: IconProps) => (
  <Px {...p}>
    {/* three equalizer bars: short, long, short */}
    <rect x="2"  y="4"  width="2" height="4" />
    <rect x="5"  y="2"  width="2" height="8" />
    <rect x="8"  y="4"  width="2" height="4" />
  </Px>
)
export const CodeIcon = (p: IconProps) => (
  <Px {...p}>
    <rect x="3" y="3" width="1" height="1" />
    <rect x="2" y="4" width="1" height="1" />
    <rect x="1" y="5" width="1" height="2" />
    <rect x="2" y="7" width="1" height="1" />
    <rect x="3" y="8" width="1" height="1" />
    <rect x="8" y="3" width="1" height="1" />
    <rect x="9" y="4" width="1" height="1" />
    <rect x="10" y="5" width="1" height="2" />
    <rect x="9" y="7" width="1" height="1" />
    <rect x="8" y="8" width="1" height="1" />
    <rect x="6" y="2" width="1" height="1" />
    <rect x="5" y="4" width="1" height="1" />
    <rect x="5" y="6" width="1" height="1" />
    <rect x="4" y="8" width="1" height="1" />
    <rect x="6" y="9" width="1" height="1" />
  </Px>
)
export const ControlIcon = (p: IconProps) => (
  <Px {...p}>
    <rect x="1" y="2" width="10" height="6" />
    <rect x="2" y="3" width="8" height="4" fill="#ffffff" fillOpacity="0.7" />
    <rect x="4" y="9" width="4" height="1" />
    <rect x="3" y="10" width="6" height="1" />
  </Px>
)
export const BrowserIcon = (p: IconProps) => (
  <Px {...p}>
    <rect x="2" y="2" width="8" height="8" />
    <rect x="3" y="3" width="6" height="6" fill="#ffffff" fillOpacity="0.7" />
    <rect x="2" y="2" width="8" height="2" />
    <rect x="3" y="2" width="1" height="1" fill="#ffffff" />
    <rect x="5" y="2" width="1" height="1" fill="#ffffff" />
  </Px>
)
export const FilesIcon = (p: IconProps) => (
  <Px {...p}>
    <rect x="1" y="3" width="4" height="1" />
    <rect x="5" y="2" width="2" height="1" />
    <rect x="1" y="4" width="10" height="6" />
  </Px>
)
export const MemoryIcon = (p: IconProps) => (
  <Px {...p}>
    <rect x="2" y="2" width="2" height="2" />
    <rect x="5" y="2" width="2" height="2" />
    <rect x="8" y="2" width="2" height="2" />
    <rect x="2" y="5" width="2" height="2" />
    <rect x="5" y="5" width="2" height="2" />
    <rect x="8" y="5" width="2" height="2" />
    <rect x="2" y="8" width="2" height="2" />
    <rect x="5" y="8" width="2" height="2" />
    <rect x="8" y="8" width="2" height="2" />
  </Px>
)
export const CanvasIcon = (p: IconProps) => (
  <Px {...p}>
    <rect x="1" y="1" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1" />
    <rect x="3" y="3" width="2" height="2" />
    <rect x="6" y="5" width="3" height="3" />
    <rect x="4" y="8" width="2" height="1" />
  </Px>
)
export const FlowIcon = (p: IconProps) => (
  <Px {...p}>
    <rect x="6" y="1" width="3" height="2" />
    <rect x="5" y="3" width="3" height="1" />
    <rect x="4" y="4" width="3" height="1" />
    <rect x="3" y="5" width="5" height="2" />
    <rect x="4" y="7" width="3" height="1" />
    <rect x="5" y="8" width="3" height="1" />
    <rect x="3" y="9" width="3" height="2" />
  </Px>
)
export const TerminalIcon = (p: IconProps) => (
  <Px {...p}>
    <rect x="1" y="2" width="10" height="8" />
    <rect x="2" y="3" width="8" height="6" fill="#ffffff" fillOpacity="0.85" />
    <rect x="3" y="5" width="1" height="1" />
    <rect x="4" y="6" width="1" height="1" />
    <rect x="3" y="7" width="1" height="1" />
    <rect x="6" y="7" width="3" height="1" />
  </Px>
)
export const SettingsIcon = (p: IconProps) => (
  <Px {...p} viewBox="0 0 14 14">
    {/* 14x14 gear: 8 teeth around a round body with a hole */}
    {/* teeth at N/S/E/W and the four diagonals */}
    {/* north tooth */}
    <rect x="6" y="0" width="2" height="2" />
    {/* south tooth */}
    <rect x="6" y="12" width="2" height="2" />
    {/* west tooth */}
    <rect x="0" y="6" width="2" height="2" />
    {/* east tooth */}
    <rect x="12" y="6" width="2" height="2" />
    {/* NW diagonal tooth */}
    <rect x="2" y="2" width="2" height="2" />
    {/* NE */}
    <rect x="10" y="2" width="2" height="2" />
    {/* SW */}
    <rect x="2" y="10" width="2" height="2" />
    {/* SE */}
    <rect x="10" y="10" width="2" height="2" />
    {/* round body — pixelated circle */}
    <rect x="4" y="2" width="6" height="1" />
    <rect x="3" y="3" width="8" height="1" />
    <rect x="2" y="4" width="10" height="2" />
    <rect x="2" y="6" width="3" height="2" />
    <rect x="9" y="6" width="3" height="2" />
    <rect x="2" y="8" width="10" height="2" />
    <rect x="3" y="10" width="8" height="1" />
    <rect x="4" y="11" width="6" height="1" />
    {/* centre hole */}
    <rect x="5" y="5" width="4" height="4" fill="#ffffff" fillOpacity="0.95" />
    <rect x="5" y="5" width="1" height="1" fill="currentColor" />
    <rect x="8" y="5" width="1" height="1" fill="currentColor" />
    <rect x="5" y="8" width="1" height="1" fill="currentColor" />
    <rect x="8" y="8" width="1" height="1" fill="currentColor" />
  </Px>
)
export const PlusIcon = (p: IconProps) => (
  <Px {...p}>
    <rect x="5" y="2" width="2" height="8" />
    <rect x="2" y="5" width="8" height="2" />
  </Px>
)
export const CloseIcon = (p: IconProps) => (
  <Px {...p}>
    <rect x="2" y="2" width="1" height="1" />
    <rect x="3" y="3" width="1" height="1" />
    <rect x="4" y="4" width="1" height="1" />
    <rect x="5" y="5" width="2" height="2" />
    <rect x="7" y="4" width="1" height="1" />
    <rect x="8" y="3" width="1" height="1" />
    <rect x="9" y="2" width="1" height="1" />
    <rect x="7" y="7" width="1" height="1" />
    <rect x="8" y="8" width="1" height="1" />
    <rect x="9" y="9" width="1" height="1" />
    <rect x="4" y="7" width="1" height="1" />
    <rect x="3" y="8" width="1" height="1" />
    <rect x="2" y="9" width="1" height="1" />
  </Px>
)
export const MinIcon = (p: IconProps) => (
  <Px {...p}>
    <rect x="2" y="6" width="8" height="2" />
  </Px>
)
export const SendIcon = (p: IconProps) => (
  <Px {...p}>
    {/* arrow right */}
    <rect x="2"  y="5"  width="7" height="2" />
    <rect x="7"  y="3"  width="1" height="6" />
    <rect x="8"  y="4"  width="1" height="4" />
    <rect x="9"  y="5"  width="1" height="2" />
  </Px>
)
export const SpeakerOnIcon = (p: IconProps) => (
  <Px {...p}>
    {/* speaker cone and two waves */}
    <rect x="2" y="4" width="2" height="4" />
    <rect x="4" y="3" width="1" height="6" />
    <rect x="5" y="2" width="1" height="8" />
    <rect x="6" y="1" width="1" height="10" />
    {/* waves */}
    <rect x="8" y="3" width="1" height="6" />
    <rect x="10" y="1" width="1" height="10" />
  </Px>
)
export const SpeakerOffIcon = (p: IconProps) => (
  <Px {...p}>
    <rect x="2" y="4" width="2" height="4" />
    <rect x="4" y="3" width="1" height="6" />
    <rect x="5" y="2" width="1" height="8" />
    <rect x="6" y="1" width="1" height="10" />
    {/* X on the right */}
    <rect x="8" y="3" width="1" height="1" />
    <rect x="9" y="4" width="1" height="1" />
    <rect x="10" y="5" width="1" height="1" />
    <rect x="9" y="6" width="1" height="1" />
    <rect x="8" y="7" width="1" height="1" />
    <rect x="10" y="3" width="1" height="1" />
    <rect x="8" y="5" width="1" height="1" />
    <rect x="10" y="7" width="1" height="1" />
  </Px>
)

export const ChevronDown = (p: IconProps) => (
  <Px {...p}>
    <rect x="2" y="4" width="2" height="1" />
    <rect x="3" y="5" width="2" height="1" />
    <rect x="4" y="6" width="2" height="1" />
    <rect x="5" y="7" width="2" height="1" />
    <rect x="6" y="6" width="2" height="1" />
    <rect x="7" y="5" width="2" height="1" />
    <rect x="8" y="4" width="2" height="1" />
  </Px>
)
