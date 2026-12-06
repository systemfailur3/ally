import { ChatIcon, MicIcon, MemoryIcon, SettingsIcon } from './icons'

export type ToolId = 'chat' | 'voice' | 'memory'

interface SidebarProps {
  active: ToolId
  onChange: (id: ToolId) => void
  onSettings: () => void
}

type Tool = {
  id: ToolId
  label: string
  Icon: (p: { size?: number; className?: string }) => React.JSX.Element
}

const TOOLS: Tool[] = [
  { id: 'chat',   label: 'CHAT',   Icon: ChatIcon },
  { id: 'voice',  label: 'VOICE',  Icon: MicIcon },
  { id: 'memory', label: 'MEMORY', Icon: MemoryIcon },
]

export function Sidebar({ active, onChange, onSettings }: SidebarProps) {
  return (
    <aside className="w-[76px] shrink-0 h-full flex flex-col items-stretch px-sidebar no-drag">
      <div
        className="h-[60px] flex flex-col items-center justify-center border-b-2 leading-none gap-1.5"
        style={{ borderColor: 'var(--accent-light)' }}
      >
        <span className="ally-neon text-xl font-pixel font-bold tracking-[0.2em]">ALLY</span>
        <svg viewBox="0 0 9 5" shapeRendering="crispEdges" style={{ width: 22, height: 12, imageRendering: 'pixelated' }}>
          <g className="ally-eyes-blink" style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
            <rect x="1" y="0" width="1" height="2" fill="var(--accent)" />
            <rect x="7" y="0" width="1" height="2" fill="var(--accent)" />
          </g>
          <rect x="2" y="3" width="1" height="1" fill="var(--accent)" />
          <rect x="3" y="4" width="3" height="1" fill="var(--accent)" />
          <rect x="6" y="3" width="1" height="1" fill="var(--accent)" />
        </svg>
      </div>

      <div className="flex-1 flex flex-col items-center py-2 gap-1 overflow-y-auto scrollbar-px w-full">
        {TOOLS.map((tool) => {
          const isActive = active === tool.id
          const colorClass = isActive ? 'ally-side-text-active' : 'ally-side-text-on'

          return (
            <button
              key={tool.id}
              onClick={() => onChange(tool.id)}
              title={tool.label}
              className={`relative w-[64px] h-[54px] flex flex-col items-center justify-center gap-1 transition ally-side-btn ${
                isActive ? 'px-side-active' : 'px-side-btn'
              } cursor-pointer ${colorClass}`}
            >
              <tool.Icon size={16} />
              <span className="px-terminal text-[10px] leading-none text-center">{tool.label}</span>
            </button>
          )
        })}
      </div>

      <button
        onClick={onSettings}
        title="Settings"
        className="ally-side-btn w-[64px] h-[54px] mx-auto mb-2 flex flex-col items-center justify-center gap-1 px-side-btn ally-side-text-on transition"
      >
        <SettingsIcon size={16} />
        <span className="px-terminal text-[10px] leading-none">SET</span>
      </button>
    </aside>
  )
}
