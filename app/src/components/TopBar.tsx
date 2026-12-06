import { useState } from 'react'
import type { ToolId } from './Sidebar'
import { ChatIcon, MicIcon, MemoryIcon, ChevronDown } from './icons'
import { WindowControls } from './WindowControls'
import { useLang } from '../i18n'
import type { Providers } from '../core'

interface TopBarProps {
  activeTool: ToolId
  connected: boolean
  provider: string
  providers: Providers
  onProviderChange: (id: string) => void
}

const TAB_META: Record<ToolId, { label: string; Icon: (p: { size?: number; className?: string }) => React.JSX.Element }> = {
  chat:   { label: 'CHAT',   Icon: ChatIcon },
  voice:  { label: 'VOICE',  Icon: MicIcon },
  memory: { label: 'MEMORY', Icon: MemoryIcon },
}

const TIER_HINT: Record<string, string> = {
  strong: 'best quality',
  fast: 'fastest',
  local: 'offline, on this machine',
}

type ModelOption = { id: string; label: string; badge: string; hint: string; off?: boolean }

function options(providers: Providers): ModelOption[] {
  const list: ModelOption[] = [
    { id: 'auto', label: 'AUTO', badge: 'route', hint: 'picks a model per message, falls back if one is down' },
  ]
  for (const [id, p] of Object.entries(providers)) {
    list.push({
      id,
      label: `${id.toUpperCase()} · ${p.model}`,
      badge: p.available ? p.tier : 'cooling',
      hint: p.available
        ? `${TIER_HINT[p.tier] ?? p.tier}${p.ttft_ms != null ? ` · first token ${p.ttft_ms} ms` : ''}`
        : 'failed recently, skipped for a while',
      off: !p.available,
    })
  }
  return list
}

export function TopBar({ activeTool, connected, provider, providers, onProviderChange }: TopBarProps) {
  const { t } = useLang()
  const MODELS = options(providers)
  const model = MODELS.find((m) => m.id === provider) ?? MODELS[0]
  const [open, setOpen] = useState(false)
  const meta = TAB_META[activeTool]

  return (
    <header className="flex items-end h-[52px] mx-3 pb-0 gap-2 drag-region select-none">
      <div className="flex items-end gap-1 no-drag">
        <div className="px-tab-active min-w-[170px] px-5 gap-2.5 flex items-center">
          <span className="w-2 h-2 bg-white/90 ally-pulse" />
          <meta.Icon size={14} className="text-white" />
          <span className="px-terminal text-base flex-1">{meta.label}</span>
        </div>
      </div>

      <div className="flex-1" />

      <div className="flex items-center gap-1.5 no-drag px-2 pb-2.5">
        <span
          className={`inline-block w-2 h-2 ${connected ? 'ally-pulse' : ''}`}
          style={{
            background: connected ? '#10b981' : '#f59e0b',
            boxShadow: connected ? '0 0 8px rgba(16,185,129,0.7)' : 'none',
          }}
        />
        <span className={`px-terminal text-sm ${connected ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
          {connected ? t('status.online') : t('status.offline')}
        </span>
      </div>

      <div className="relative flex items-center no-drag pb-2.5">
        <button
          onClick={() => setOpen(!open)}
          className="px-card flex items-center gap-2 px-3 py-1 hover:bg-sky-50 dark:hover:bg-sky-900/40"
        >
          <span className="px-terminal text-sm">{model.label}</span>
          <ChevronDown size={10} className="opacity-60" />
        </button>
        {open && (
          <div className="absolute right-0 top-[36px] z-40 px-panel py-1 min-w-[280px]">
            {MODELS.map((m) => (
              <button
                key={m.id}
                onClick={() => {
                  onProviderChange(m.id)
                  setOpen(false)
                }}
                className={`w-full flex flex-col items-stretch px-3 py-1.5 text-left transition ${
                  m.id === model.id
                    ? 'text-white'
                    : m.off
                    ? 'opacity-60 hover-accent-bg'
                    : 'hover-accent-bg'
                }`}
                style={m.id === model.id ? { background: 'var(--accent)' } : {}}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="px-terminal text-sm">{m.label}</span>
                  <span
                    className={`px-terminal text-[10px] ${
                      m.id === model.id
                        ? 'text-sky-100'
                        : m.off
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {m.badge.toUpperCase()}
                  </span>
                </div>
                {m.hint && (
                  <span className={`px-terminal text-[10px] mt-0.5 ${
                    m.id === model.id ? 'text-sky-100/80' : 'text-slate-500 dark:text-slate-400'
                  }`}>
                    {m.hint}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="pb-2.5">
        <WindowControls />
      </div>
    </header>
  )
}
