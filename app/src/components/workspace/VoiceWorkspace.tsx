import { useEffect, useRef } from 'react'
import { useLang } from '../../i18n'
import type { ChatMsg } from '../../types'

export type VoiceState = 'idle' | 'recording' | 'transcribing'

interface Props {
  state: VoiceState
  lastTranscript: string
  lastLang: string
  connected: boolean
  messages: ChatMsg[]
}

export function VoiceWorkspace({ state, lastTranscript, lastLang, connected, messages }: Props) {
  const { t } = useLang()
  const scrollRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, lastTranscript])

  const indicator =
    !connected ? t('voice.noConn')
    : state === 'recording' ? t('voice.listening')
    : state === 'transcribing' ? t('voice.transcribing')
    : t('voice.idle')

  const dotColor =
    state === 'recording' ? 'bg-rose-500'
    : state === 'transcribing' ? 'bg-amber-400'
    : 'bg-sky-400'

  const barColor =
    state === 'recording' ? 'bg-rose-500'
    : state === 'transcribing' ? 'bg-amber-400'
    : 'bg-sky-400'

  return (
    <div className="h-full flex flex-col">
      {/* conversation */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto scrollbar-px p-6 space-y-2 min-h-0">
        {messages.length === 0 && (
          <div className="text-center py-8 px-terminal text-slate-500">
            &gt; hold <kbd className="px-card px-1.5 py-0.5">SPACE</kbd> or the mic button below
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.from === 'me' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[75%] px-3 py-1.5 text-sm font-pixel whitespace-pre-wrap ${
                m.from === 'me' ? 'px-bubble-me' : 'px-bubble-ally'
              }`}
            >
              {m.text}
              {m.streaming && <span className="ally-cursor">▮</span>}
            </div>
          </div>
        ))}
      </div>

      {/* waveform, state and the last transcript */}
      <div className="border-t-2 border-sky-200 dark:border-sky-800 p-4 space-y-3 shrink-0">
        <div className="flex items-end justify-center gap-1 h-12">
          {Array.from({ length: 18 }).map((_, i) => (
            <div
              key={i}
              className={`w-1.5 ${barColor}`}
              style={{
                height: state === 'recording' ? undefined : '4px',
                animation:
                  state === 'recording'
                    ? `vox-${i % 4} 0.55s steps(2) infinite`
                    : 'none',
                animationDelay: `${i * 0.03}s`,
                transition: 'height 0.18s',
              }}
            />
          ))}
        </div>

        <div className="flex items-center justify-center gap-3">
          <span className={`w-2.5 h-2.5 ${dotColor} ${state !== 'idle' ? 'animate-pulse' : ''}`} />
          <span className="px-terminal text-base text-slate-700 dark:text-slate-200">{indicator}</span>
          {lastLang && (
            <span className="px-terminal text-xs text-slate-500">· {lastLang.toUpperCase()}</span>
          )}
        </div>

        {lastTranscript && state === 'idle' && (
          <div className="text-center px-terminal text-xs text-slate-500 max-w-2xl mx-auto">
            &gt; you said: “{lastTranscript}”
          </div>
        )}
      </div>
    </div>
  )
}
