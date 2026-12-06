import { useCallback, useEffect, useRef, useState } from 'react'
import type { ToolId } from './components/Sidebar'
import { Sidebar } from './components/Sidebar'
import { TopBar } from './components/TopBar'
import { BottomBar } from './components/BottomBar'
import { Particles } from './components/Particles'
import { ChatWorkspace } from './components/workspace/ChatWorkspace'
import { VoiceWorkspace, type VoiceState } from './components/workspace/VoiceWorkspace'
import { MemoryWorkspace } from './components/workspace/MemoryWorkspace'
import { SettingsModal } from './components/SettingsModal'
import type { AllyMood } from './components/AllyMascot'
import type { ChatMsg } from './types'
import { LangProvider } from './i18n'
import { playJarvisTTS, stop as stopJarvisTTS, ensureCtx as ensureAudioCtx } from './audio/jarvisFx'
import { wsUrl, type Providers } from './core'

export type ThemeId = 'light' | 'dark'
export type ScaleId = 12 | 14 | 16 | 18

/** localStorage that never throws (private windows, disabled storage). */
function stored<T>(key: string, fallback: T, parse: (v: string) => T | undefined = (v) => v as T): T {
  try {
    const v = localStorage.getItem(key)
    return v === null ? fallback : (parse(v) ?? fallback)
  } catch {
    return fallback
  }
}
function store(key: string, value: string) {
  try { localStorage.setItem(key, value) } catch { /* ignore */ }
}

function AppShell() {
  const [tool, setTool] = useState<ToolId>('chat')
  const [messages, setMessages] = useState<ChatMsg[]>([])
  const [connected, setConnected] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)
  const [providers, setProviders] = useState<Providers>({})
  const [voiceAvailable, setVoiceAvailable] = useState(false)
  const [voiceState, setVoiceState] = useState<VoiceState>('idle')
  const [lastTranscript, setLastTranscript] = useState('')
  const [lastLang, setLastLang] = useState('')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [speakOn, setSpeakOn] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [voiceId, setVoiceId] = useState(() => stored('ally-voice', 'en-US-AriaNeural'))
  const [voiceFx, setVoiceFx] = useState(() => stored('ally-voicefx', 0.65, (v) => (Number.isFinite(+v) ? +v : undefined)))
  const [provider, setProvider] = useState(() => stored('ally-provider', 'auto'))
  const [uiTheme, setUiTheme] = useState(() => stored('ally-uitheme', 'pixel'))
  const [uiFont, setUiFont] = useState(() => stored('ally-uifont', 'pixelify'))
  const [uiAccent, setUiAccent] = useState(() => stored('ally-uiaccent', 'sky'))
  const [theme, setTheme] = useState<ThemeId>(() => stored<ThemeId>('ally-theme', 'light'))
  const [scale, setScale] = useState<ScaleId>(() =>
    stored<ScaleId>('ally-scale', 16, (v) => ([12, 14, 16, 18].includes(+v) ? (+v as ScaleId) : undefined)))
  const wsRef = useRef<WebSocket | null>(null)

  useEffect(() => {
    document.documentElement.style.fontSize = `${scale}px`
    store('ally-scale', String(scale))
  }, [scale])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    document.body.classList.toggle('dark', theme === 'dark')
    store('ally-theme', theme)
  }, [theme])

  useEffect(() => {
    store('ally-voice', voiceId)
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'set_voice', voice: voiceId }))
    }
  }, [voiceId])

  useEffect(() => { store('ally-voicefx', String(voiceFx)) }, [voiceFx])
  useEffect(() => { store('ally-provider', provider) }, [provider])
  useEffect(() => { store('ally-uitheme', uiTheme); document.body.dataset.uiTheme = uiTheme }, [uiTheme])
  useEffect(() => { store('ally-uifont', uiFont); document.body.dataset.uiFont = uiFont }, [uiFont])
  useEffect(() => { store('ally-uiaccent', uiAccent); document.body.dataset.uiAccent = uiAccent }, [uiAccent])

  // API keys go straight to the core, which keeps them in the OS credential store.
  // The UI never stores them (no localStorage).
  const saveApiKey = useCallback((providerName: string, key: string) => {
    wsRef.current?.send(JSON.stringify({ type: 'set_api_key', provider: providerName, key }))
  }, [])

  const testVoice = useCallback((vId: string) => {
    // Create the AudioContext inside the click handler, otherwise the browser's
    // autoplay policy blocks audio that arrives later over the socket.
    void ensureAudioCtx()
    const ws = wsRef.current
    if (!ws || ws.readyState !== WebSocket.OPEN) return
    ws.send(JSON.stringify({ type: 'tts_test', voice: vId }))
  }, [])

  useEffect(() => {
    let cancelled = false
    let retryTimer: ReturnType<typeof setTimeout> | null = null

    async function connect() {
      if (cancelled) return
      const ws = new WebSocket(await wsUrl())
      wsRef.current = ws
      ws.onopen = () => {
        setConnected(true)
        setAuthError(null)
        const savedVoice = stored('ally-voice', '')
        if (savedVoice) ws.send(JSON.stringify({ type: 'set_voice', voice: savedVoice }))
      }
      ws.onclose = (ev) => {
        setConnected(false)
        setVoiceState('idle')
        if (ev.code === 4401 || ev.code === 4403) {
          // wrong token or origin: retrying will not help, say why instead
          setAuthError(ev.code === 4401 ? 'The core rejected the token.' : 'The core rejected this origin.')
          return
        }
        if (!cancelled) retryTimer = setTimeout(connect, 1500)
      }
      ws.onmessage = (e) => {
        let data: any
        try { data = JSON.parse(e.data) } catch { return }
        switch (data.type) {
          case 'hello':
            setProviders(data.providers ?? {})
            setVoiceAvailable(Boolean(data.voice))
            break
          case 'api_key_set':
            setMessages((m) => [...m, {
              from: 'ally',
              error: !data.ok,
              text: data.ok ? `${data.provider} connected.` : `${data.provider}: ${data.error}`,
            }])
            break
          case 'providers':
            setProviders(data.providers ?? {})
            break
          case 'stream_start':
            setMessages((m) => [...m, {
              from: 'ally', text: '', streaming: true, provider: data.provider,
              skipped: (data.skipped ?? []).map((s: { provider: string }) => s.provider),
            }])
            break
          case 'stream':
            setMessages((m) => {
              const last = m[m.length - 1]
              if (last?.from === 'ally' && last.streaming) {
                return [...m.slice(0, -1), { ...last, text: last.text + (data.text ?? '') }]
              }
              return m
            })
            break
          case 'stream_end':
            setMessages((m) => {
              const last = m[m.length - 1]
              return last?.streaming ? [...m.slice(0, -1), { ...last, streaming: false }] : m
            })
            break
          case 'ptt_started':
            setVoiceState('recording')
            break
          case 'transcribing':
            setVoiceState('transcribing')
            break
          case 'transcript': {
            setVoiceState('idle')
            const text: string = data.text ?? ''
            setLastTranscript(text)
            setLastLang(data.lang ?? '')
            if (text) setMessages((m) => [...m, { from: 'me', text }])
            break
          }
          case 'cleared':
            setMessages([])
            break
          case 'tts_start':
            setSpeaking(true)
            break
          case 'tts_audio': {
            const bytes = Uint8Array.from(atob(data.data), (c) => c.charCodeAt(0))
            void playJarvisTTS(bytes.buffer, {
              intensity: voiceFx,
              onEnded: () => setSpeaking(false),
              onError: () => setSpeaking(false),
            })
            break
          }
          case 'error': {
            setVoiceState('idle')
            const detail = (data.detail ?? []).map((d: { provider: string; error: string }) =>
              `${d.provider}: ${d.error}`).join(' · ')
            setMessages((m) => [...m, { from: 'ally', error: true, text: detail ? `${data.text} ${detail}` : data.text }])
            break
          }
          default:
            break
        }
      }
    }
    void connect()
    return () => {
      cancelled = true
      if (retryTimer) clearTimeout(retryTimer)
      wsRef.current?.close()
    }
    // voiceFx is read when audio arrives; reconnecting on every change is not wanted
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const sendChat = useCallback((text: string) => {
    const ws = wsRef.current
    if (!ws || ws.readyState !== WebSocket.OPEN) return
    setMessages((m) => [...m, { from: 'me', text }])
    ws.send(JSON.stringify({ type: 'message', text, speak: speakOn && voiceAvailable, voice: voiceId, provider }))
  }, [speakOn, voiceAvailable, voiceId, provider])

  const pttStart = useCallback(() => {
    wsRef.current?.send(JSON.stringify({ type: 'ptt_start' }))
  }, [])
  const pttStop = useCallback(() => {
    wsRef.current?.send(JSON.stringify({ type: 'ptt_stop', voice: voiceId, provider }))
  }, [voiceId, provider])

  const stopSpeaking = useCallback(() => {
    stopJarvisTTS()
    setSpeaking(false)
  }, [])

  const mood: AllyMood =
    speaking ? 'speaking'
    : voiceState === 'recording' ? 'listening'
    : voiceState === 'transcribing' ? 'thinking'
    : messages[messages.length - 1]?.streaming ? 'thinking'
    : 'calm'

  return (
    <div className="h-screen w-screen flex font-pixel relative overflow-hidden">
      <Particles />

      <div className="relative z-10 flex">
        <Sidebar active={tool} onChange={setTool} onSettings={() => setSettingsOpen(true)} />
      </div>

      <div className="relative z-10 flex-1 flex flex-col min-w-0">
        <TopBar
          activeTool={tool}
          connected={connected}
          provider={provider}
          providers={providers}
          onProviderChange={setProvider}
        />

        <main className="flex-1 px-panel mx-3 mb-2 overflow-hidden min-h-0">
          {authError && (
            <div className="m-4 p-3 border-2 border-rose-400 text-rose-700 dark:text-rose-300 px-terminal text-sm">
              {authError} Start the app through Electron, or set VITE_ALLY_TOKEN for browser development.
            </div>
          )}
          {tool === 'chat' && <ChatWorkspace messages={messages} />}
          {tool === 'voice' && (
            <VoiceWorkspace
              state={voiceState}
              lastTranscript={lastTranscript}
              lastLang={lastLang}
              connected={connected}
              messages={messages}
            />
          )}
          {tool === 'memory' && <MemoryWorkspace />}
        </main>

        <div className="mx-3 mb-3">
          <BottomBar
            connected={connected}
            voiceState={voiceState}
            mood={mood}
            onSend={sendChat}
            onPttStart={pttStart}
            onPttStop={pttStop}
            speakOn={speakOn}
            onSpeakToggle={() => setSpeakOn((s) => !s)}
            speaking={speaking}
            onStopSpeaking={stopSpeaking}
          />
        </div>
      </div>

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        theme={theme}
        scale={scale}
        onThemeChange={setTheme}
        onScaleChange={setScale}
        voiceId={voiceId}
        onVoiceChange={setVoiceId}
        voiceFx={voiceFx}
        onVoiceFxChange={setVoiceFx}
        uiTheme={uiTheme}
        onUiThemeChange={setUiTheme}
        uiFont={uiFont}
        onUiFontChange={setUiFont}
        uiAccent={uiAccent}
        onUiAccentChange={setUiAccent}
        providers={providers}
        voiceAvailable={voiceAvailable}
        onSaveApiKey={saveApiKey}
        onClearChat={() => setMessages([])}
        onTestVoice={testVoice}
      />
    </div>
  )
}

export default function App() {
  return (
    <LangProvider>
      <AppShell />
    </LangProvider>
  )
}

declare global {
  interface Window {
    ally?: {
      version: string
      platform: string
      getToken: () => Promise<string>
      minimize: () => void
      close: () => void
    }
  }
}
