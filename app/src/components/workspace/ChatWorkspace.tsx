import { useEffect, useRef } from 'react'
import type { ChatMsg } from '../../types'
import { useLang } from '../../i18n'

interface Props {
  messages: ChatMsg[]
}

export function ChatWorkspace({ messages }: Props) {
  const ref = useRef<HTMLDivElement | null>(null)
  const { t } = useLang()

  useEffect(() => {
    ref.current?.scrollTo({ top: ref.current.scrollHeight, behavior: 'smooth' })
  }, [messages])

  return (
    <div ref={ref} className="h-full overflow-y-auto scrollbar-px p-6 space-y-2">
      {messages.length === 0 && (
        <div className="text-center py-12">
          <div className="px-terminal text-slate-500 mb-2">{t('chat.empty')}</div>
          <div className="px-terminal text-slate-400 text-sm">{t('chat.emptyHint')}</div>
        </div>
      )}
      {messages.map((m, i) => (
        <div key={i} className={`flex ${m.from === 'me' ? 'justify-end' : 'justify-start'}`}>
          <div
            className={`max-w-[70%] px-3.5 py-2 text-base font-pixel whitespace-pre-wrap ${
              m.from === 'me' ? 'px-bubble-me' : 'px-bubble-ally'
            } ${m.error ? 'text-rose-700 dark:text-rose-300' : ''}`}
          >
            {m.text}
            {m.streaming && <span className="ally-cursor">▮</span>}
            {m.from === 'ally' && m.provider && !m.streaming && (
              <span className="block mt-1 text-[10px] px-terminal opacity-60">
                via {m.provider}
                {m.skipped && m.skipped.length > 0 && <> · {m.skipped.join(', ')} unavailable, switched automatically</>}
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
