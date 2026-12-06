import { useEffect, useState } from 'react'
import { Smiley, type SmileyMood } from './Smiley'
import { MicIcon, SendIcon, SpeakerOnIcon, SpeakerOffIcon } from './icons'
import type { VoiceState } from './workspace/VoiceWorkspace'
import type { AllyMood } from './AllyMascot'

interface BottomBarProps {
  connected: boolean
  voiceState: VoiceState
  mood: AllyMood
  onSend: (text: string) => void
  onPttStart: () => void
  onPttStop: () => void
  speakOn: boolean
  onSpeakToggle: () => void
  speaking: boolean
  onStopSpeaking: () => void
}

const MOOD_TO_SMILEY: Record<AllyMood, SmileyMood> = {
  calm:      'calm',
  listening: 'listening',
  thinking:  'thinking',
  speaking:  'speaking',
  sleeping:  'sleeping',
}

export function BottomBar({
  connected,
  voiceState,
  mood,
  onSend,
  onPttStart,
  onPttStop,
  speakOn,
  onSpeakToggle,
  speaking,
  onStopSpeaking,
}: BottomBarProps) {
  const [input, setInput] = useState('')
  const [focused, setFocused] = useState(false)
  const [hovered, setHovered] = useState(false)

  useEffect(() => {
    let pressed = false
    const down = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat || !connected) return
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return
      e.preventDefault()
      if (!pressed) {
        pressed = true
        onPttStart()
      }
    }
    const up = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return
      if (pressed) {
        pressed = false
        onPttStop()
      }
    }
    document.addEventListener('keydown', down)
    document.addEventListener('keyup', up)
    return () => {
      document.removeEventListener('keydown', down)
      document.removeEventListener('keyup', up)
    }
  }, [connected, onPttStart, onPttStop])

  const submit = () => {
    const t = input.trim()
    if (!t) return
    onSend(t)
    setInput('')
  }

  const recording = voiceState === 'recording'

  let smileyMood: SmileyMood = MOOD_TO_SMILEY[mood]
  if (speaking) smileyMood = 'speaking'
  else if (recording) smileyMood = 'listening'
  else if (voiceState === 'transcribing') smileyMood = 'thinking'
  else if (input.length > 0 && focused) smileyMood = 'happy'
  else if (hovered) smileyMood = 'happy'

  return (
    <div className="h-[88px] no-drag flex items-end gap-2 px-4 pb-3 px-bottombar relative">
      <div
        className="flex-1 relative"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        <div className="absolute right-3 -top-9 z-20 pointer-events-none">
          <Smiley mood={smileyMood} size={52} />
        </div>

        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder="ask ally anything…"
          disabled={!connected}
          className="px-input w-full pl-4 pr-[80px] h-[44px] text-base text-slate-800 placeholder:text-slate-400"
        />
      </div>

      {/* Toggle speak / Stop speaking */}
      <button
        onClick={speaking ? onStopSpeaking : onSpeakToggle}
        title={speaking ? 'Stop speaking' : speakOn ? 'Spoken replies on, click to turn off' : 'Spoken replies off, click to turn on'}
        className={`h-[44px] w-[44px] flex items-center justify-center shrink-0 ${
          speaking ? 'px-btn !bg-amber-500 !border-amber-700' : speakOn ? 'px-btn' : 'px-btn opacity-60'
        }`}
      >
        {speakOn ? <SpeakerOnIcon size={16} /> : <SpeakerOffIcon size={16} />}
      </button>

      <button
        onClick={submit}
        disabled={!connected || !input.trim()}
        className="px-btn h-[44px] w-[44px] flex items-center justify-center shrink-0"
        title="Send (Enter)"
      >
        <SendIcon size={14} />
      </button>

      <button
        onMouseDown={() => connected && onPttStart()}
        onMouseUp={() => onPttStop()}
        onMouseLeave={() => recording && onPttStop()}
        disabled={!connected || voiceState === 'transcribing'}
        title="Hold to talk (or Space)"
        className={`h-[44px] w-[44px] flex items-center justify-center shrink-0 ${
          recording ? 'px-btn !bg-rose-500 !border-rose-700' : 'px-btn'
        }`}
      >
        <MicIcon size={18} />
      </button>
    </div>
  )
}
