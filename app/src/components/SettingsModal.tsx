import { useEffect, useMemo, useState } from 'react'
import type { ThemeId, ScaleId } from '../App'
import { CloseIcon } from './icons'
import { useLang, LANG_LABELS, type Lang } from '../i18n'
import type { Providers } from '../core'

interface Props {
  open: boolean
  onClose: () => void
  theme: ThemeId
  scale: ScaleId
  onThemeChange: (t: ThemeId) => void
  onScaleChange: (s: ScaleId) => void
  voiceId: string
  onVoiceChange: (v: string) => void
  voiceFx: number
  onVoiceFxChange: (v: number) => void
  uiTheme: string
  onUiThemeChange: (t: string) => void
  uiFont: string
  onUiFontChange: (f: string) => void
  uiAccent: string
  onUiAccentChange: (a: string) => void
  providers: Providers
  voiceAvailable: boolean
  onSaveApiKey: (provider: string, key: string) => void
  onClearChat: () => void
  onTestVoice: (voiceId: string) => void
}

const VOICES = [
  { id: 'en-US-AriaNeural',     label: 'Aria (EN · f)' },
  { id: 'en-US-GuyNeural',      label: 'Guy (EN · m)' },
  { id: 'en-GB-SoniaNeural',    label: 'Sonia (EN-GB · f)' },
  { id: 'de-AT-IngridNeural',   label: 'Ingrid (DE-AT · f)' },
  { id: 'de-DE-ConradNeural',   label: 'Conrad (DE · m)' },
  { id: 'uk-UA-PolinaNeural',   label: 'Polina (UK · f)' },
  { id: 'uk-UA-OstapNeural',    label: 'Ostap (UK · m)' },
  { id: 'ru-RU-SvetlanaNeural', label: 'Svetlana (RU · f)' },
  { id: 'ru-RU-DmitryNeural',   label: 'Dmitry (RU · m)' },
]

const UI_THEMES = [
  { id: 'pixel',     label: 'PIXEL · 8-BIT' },
  { id: 'glass',     label: 'LIQUID GLASS' },
  { id: 'regular',   label: 'REGULAR' },
  { id: 'cyberpunk', label: 'CYBERPUNK' },
]

// each font option is rendered in its own typeface
const FONT_FAMILIES: Record<string, string> = {
  pixelify: '"Pixelify Sans", sans-serif',
  vt323:    'VT323, monospace',
  inter:    'Inter, system-ui, sans-serif',
  orbitron: 'Orbitron, sans-serif',
  caveat:   'Caveat, cursive',
  mono:     '"JetBrains Mono", monospace',
  system:   '-apple-system, "Segoe UI", system-ui, sans-serif',
}
const UI_FONTS = [
  { id: 'pixelify', label: 'Pixelify Sans' },
  { id: 'vt323',    label: 'VT323' },
  { id: 'inter',    label: 'Inter' },
  { id: 'orbitron', label: 'Orbitron' },
  { id: 'caveat',   label: 'Caveat' },
  { id: 'mono',     label: 'JetBrains Mono' },
  { id: 'system',   label: 'System UI' },
]

const UI_ACCENTS = [
  { id: 'sky',     label: 'SKY',     color: '#3a8ff5' },
  { id: 'violet',  label: 'VIOLET',  color: '#8b5cf6' },
  { id: 'emerald', label: 'EMERALD', color: '#10b981' },
  { id: 'rose',    label: 'ROSE',    color: '#f43f5e' },
  { id: 'amber',   label: 'AMBER',   color: '#f59e0b' },
]

const API_PROVIDERS = [
  { id: 'anthropic',  label: 'Anthropic',  placeholder: 'sk-ant-...' },
  { id: 'gemini',     label: 'Google Gemini', placeholder: 'AIza...' },
  { id: 'cerebras',   label: 'Cerebras',   placeholder: 'csk-...' },
  { id: 'groq',       label: 'Groq',       placeholder: 'gsk_...' },
  { id: 'openrouter', label: 'OpenRouter', placeholder: 'sk-or-...' },
]

interface Draft {
  theme: ThemeId
  scale: ScaleId
  lang: Lang
  voiceId: string
  voiceFx: number
  uiTheme: string
  uiFont: string
  uiAccent: string
}

export function SettingsModal(props: Props) {
  const {
    open, onClose,
    theme, scale, onThemeChange, onScaleChange,
    voiceId, onVoiceChange, voiceFx, onVoiceFxChange,
    uiTheme, onUiThemeChange, uiFont, onUiFontChange, uiAccent, onUiAccentChange,
    providers, voiceAvailable, onSaveApiKey, onClearChat, onTestVoice,
  } = props
  const { t, lang, setLang } = useLang()

  const initial = useMemo<Draft>(() => ({
    theme, scale, lang, voiceId, voiceFx, uiTheme, uiFont, uiAccent,
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [open])

  const [draft, setDraft] = useState<Draft>(initial)

  useEffect(() => {
    if (open) setDraft(initial)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const dirty =
    draft.theme !== theme ||
    draft.scale !== scale ||
    draft.lang !== lang ||
    draft.voiceId !== voiceId ||
    draft.voiceFx !== voiceFx ||
    draft.uiTheme !== uiTheme ||
    draft.uiFont !== uiFont ||
    draft.uiAccent !== uiAccent

  const save = () => {
    if (draft.theme !== theme) onThemeChange(draft.theme)
    if (draft.scale !== scale) onScaleChange(draft.scale)
    if (draft.lang !== lang) setLang(draft.lang)
    if (draft.voiceId !== voiceId) onVoiceChange(draft.voiceId)
    if (draft.voiceFx !== voiceFx) onVoiceFxChange(draft.voiceFx)
    if (draft.uiTheme !== uiTheme) onUiThemeChange(draft.uiTheme)
    if (draft.uiFont !== uiFont) onUiFontChange(draft.uiFont)
    if (draft.uiAccent !== uiAccent) onUiAccentChange(draft.uiAccent)
  }
  const discard = () => setDraft(initial)

  if (!open) return null

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }))

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center ally-settings-overlay"
      onClick={onClose}
    >
      <div
        className="px-panel max-w-2xl w-full mx-4 max-h-[88vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between px-6 pt-5 pb-4 border-b-2 border-sky-200 dark:border-sky-700 shrink-0">
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-pixel font-semibold tracking-wide">{t('settings.title')}</h2>
            {dirty && <span className="px-terminal text-xs text-amber-600 dark:text-amber-400">// unsaved</span>}
          </div>
          <button onClick={onClose} className="px-win-btn danger" aria-label="Close">
            <CloseIcon size={12} />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto scrollbar-px px-6 py-5 space-y-5">
          <Section title="interface">
            <Row label="style">
              <Choice
                value={draft.uiTheme}
                options={UI_THEMES.map((th) => ({ id: th.id, label: th.label }))}
                onChange={(v) => set('uiTheme', v)}
              />
            </Row>
            <Row label="font">
              <Choice
                value={draft.uiFont}
                options={UI_FONTS.map((f) => ({
                  id: f.id,
                  label: f.label,
                  fontFamily: FONT_FAMILIES[f.id],
                }))}
                onChange={(v) => set('uiFont', v)}
              />
            </Row>
            <Row label="preview">
              <div
                className="px-card px-3 py-2 text-base leading-snug max-w-[260px]"
                style={{ fontFamily: FONT_FAMILIES[draft.uiFont] }}
              >
                Hello, I'm Ally, your assistant. 1234567890
              </div>
            </Row>
            <Row label="accent">
              <div className="flex gap-2">
                {UI_ACCENTS.map((a) => (
                  <button
                    key={a.id}
                    onClick={() => set('uiAccent', a.id)}
                    className={`w-8 h-8 border-2 transition ${
                      draft.uiAccent === a.id ? 'border-slate-900 dark:border-white scale-110' : 'border-white/40'
                    }`}
                    style={{ background: a.color }}
                    title={a.label}
                  />
                ))}
              </div>
            </Row>
          </Section>

          <Section title={t('settings.section.view')}>
            <Row label={t('settings.theme')}>
              <Choice
                value={draft.theme}
                options={[
                  { id: 'light', label: t('settings.theme.light') },
                  { id: 'dark',  label: t('settings.theme.dark')  },
                ]}
                onChange={(v) => set('theme', v)}
              />
            </Row>
            <Row label={t('settings.scale')}>
              <Choice<ScaleId>
                value={draft.scale}
                options={[
                  { id: 12, label: 'S' },
                  { id: 14, label: 'M' },
                  { id: 16, label: 'L' },
                  { id: 18, label: 'XL' },
                ]}
                onChange={(v) => set('scale', v)}
              />
            </Row>
            <Row label={t('settings.lang')}>
              <Choice<Lang>
                value={draft.lang}
                options={(['ru','en','de','uk'] as Lang[]).map((l) => ({ id: l, label: LANG_LABELS[l] }))}
                onChange={(v) => set('lang', v)}
              />
            </Row>
          </Section>

          <Section title={t('settings.section.voice')}>
            <Row label={t('settings.stt')}>
              <Tag amber={!voiceAvailable}>
                {voiceAvailable ? 'faster-whisper · local' : 'not installed (pip install -r requirements-full.txt)'}
              </Tag>
            </Row>
            <Row label="voice">
              <div className="flex items-center gap-2">
                <select
                  value={draft.voiceId}
                  onChange={(e) => set('voiceId', e.target.value)}
                  className="px-input px-2 py-1 text-sm max-w-[240px]"
                >
                  {VOICES.map((v) => (
                    <option key={v.id} value={v.id}>{v.label}</option>
                  ))}
                </select>
                <button
                  onClick={() => onTestVoice(draft.voiceId)}
                  className="px-btn px-3 py-1 text-xs"
                  title="Listen with the current effect"
                >
                  ▶ TEST
                </button>
              </div>
            </Row>
            <Row label="voice effect">
              <div className="flex items-center gap-2 min-w-[200px]">
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={Math.round(draft.voiceFx * 100)}
                  onChange={(e) => set('voiceFx', Number(e.target.value) / 100)}
                  className="flex-1"
                  style={{ accentColor: 'var(--accent)' }}
                />
                <span className="px-terminal text-xs text-slate-500 w-10 text-right">
                  {Math.round(draft.voiceFx * 100)}%
                </span>
                <button
                  onClick={() => { onVoiceFxChange(draft.voiceFx); onTestVoice(draft.voiceId) }}
                  className="px-btn px-3 py-1 text-xs"
                  title="Apply and listen"
                >
                  ▶
                </button>
              </div>
            </Row>
          </Section>

          <Section title="API keys">
            <div className="p-3 text-xs px-terminal text-slate-500 dark:text-slate-400 border-b-2 border-sky-100 dark:border-sky-800">
              // stored in your system keychain by the core, never in the browser
            </div>
            {API_PROVIDERS.map((p) => (
              <ApiKeyRow
                key={p.id}
                label={p.label}
                placeholder={p.placeholder}
                saved={p.id in providers}
                onSave={(k) => onSaveApiKey(p.id, k)}
              />
            ))}
          </Section>

          <Section title={t('settings.section.brain')}>
            {Object.entries(providers).map(([id, p]) => (
              <Row key={id} label={id}>
                <Tag amber={!p.available}>
                  {p.model} · {p.tier}{p.available ? '' : ' · cooling down'}
                  {p.ttft_ms != null ? ` · ${p.ttft_ms} ms` : ''}
                </Tag>
              </Row>
            ))}
            <Row label="auto"><Tag>picks per message, falls back when a model is down</Tag></Row>
          </Section>

          <Section title={t('settings.section.data')}>
            <Row label={t('settings.chat')}>
              <button
                onClick={() => { onClearChat(); onClose() }}
                className="px-3 py-1.5 text-sm font-pixel border-2 border-rose-400 text-rose-600 dark:text-rose-300 hover:bg-rose-500 hover:text-white transition"
              >
                {t('settings.clear')}
              </button>
            </Row>
          </Section>

          <Section title={t('settings.section.about')}>
            <Row label={t('settings.version')}><Tag>v0.2.0</Tag></Row>
            <Row label="core"><Tag>ws://127.0.0.1:8765 · token + origin check</Tag></Row>
          </Section>
        </div>

        <footer className="flex items-center justify-between gap-3 px-6 py-3 border-t-2 border-sky-200 dark:border-sky-700 shrink-0">
          <span className="px-terminal text-xs text-slate-500">
            {dirty ? '// unsaved changes' : '// no changes'}
          </span>
          <div className="flex gap-2">
            {/* DISCARD: outline variant of the accent */}
            <button
              onClick={discard}
              disabled={!dirty}
              className="px-discard px-5 py-1.5 text-sm font-pixel font-semibold transition disabled:opacity-30 disabled:cursor-not-allowed"
            >
              DISCARD
            </button>
            <button
              onClick={save}
              disabled={!dirty}
              className="px-btn px-5 py-1.5 text-sm font-pixel font-semibold disabled:opacity-30 disabled:cursor-not-allowed"
            >
              SAVE
            </button>
          </div>
        </footer>
      </div>
    </div>
  )
}

function ApiKeyRow({
  label, placeholder, saved, onSave,
}: {
  label: string
  placeholder: string
  saved: boolean
  onSave: (key: string) => void
}) {
  const [input, setInput] = useState('')
  const [show, setShow] = useState(false)
  return (
    <div className="flex items-center justify-between gap-3 p-3 border-b-2 border-sky-100 dark:border-sky-800 last:border-0 min-h-[52px]">
      <div className="flex items-center gap-2">
        <span className="font-pixel text-sm">{label}</span>
        {saved && <span className="px-terminal text-[10px] text-emerald-600 dark:text-emerald-400">[connected]</span>}
      </div>
      <div className="flex items-center gap-1">
        <input
          type={show ? 'text' : 'password'}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={saved ? 'replace key…' : placeholder}
          className="px-input px-2 py-1 text-sm w-[180px] text-xs disabled:opacity-40"
          style={{ fontFamily: 'JetBrains Mono, monospace' }}
        />
        <button
          onClick={() => setShow((s) => !s)}
          className="px-2 py-1 text-xs px-terminal text-slate-600 dark:text-slate-300 hover:text-slate-900 disabled:opacity-40"
          title={show ? 'hide' : 'show'}
        >
          {show ? '×' : '◉'}
        </button>
        <button
          onClick={() => { onSave(input.trim()); setInput('') }}
          disabled={!input.trim()}
          className="px-btn px-3 py-1 text-xs"
        >
          OK
        </button>
      </div>
    </div>
  )
}

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div>
    <div className="px-terminal text-sm mb-2 uppercase" style={{ color: 'var(--accent-dark)' }}>// {title}</div>
    <div className="px-card">{children}</div>
  </div>
)

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex items-center justify-between gap-4 p-3 border-b-2 border-sky-100 dark:border-sky-800 last:border-0 min-h-[52px]">
    <span className="font-pixel">{label}</span>
    <div>{children}</div>
  </div>
)

const Tag = ({ children, amber }: { children: React.ReactNode; amber?: boolean }) => (
  <span className={`px-terminal text-sm ${amber ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
    {children}
  </span>
)

function Choice<T extends string | number>({
  value,
  options,
  onChange,
}: {
  value: T
  options: Array<{ id: T; label: string; disabled?: boolean; fontFamily?: string }>
  onChange: (v: T) => void
}) {
  return (
    <div
      className="inline-flex flex-wrap gap-1 p-0.5 border-2 ally-choice-group"
      style={{ borderColor: 'var(--accent-light)' }}
    >
      {options.map((o) => (
        <button
          key={String(o.id)}
          onClick={() => !o.disabled && onChange(o.id)}
          disabled={o.disabled}
          className={`px-2.5 py-1 text-sm font-pixel font-medium transition ${
            o.id === value
              ? 'text-white shadow-[inset_0_2px_0_rgba(255,255,255,0.3),inset_0_-2px_0_rgba(0,0,0,0.18)]'
              : o.disabled
              ? 'text-slate-400 dark:text-slate-600 cursor-not-allowed'
              : 'text-slate-700 dark:text-slate-300 hover:bg-sky-100 dark:hover:bg-sky-800/50'
          }`}
          style={{
            ...(o.fontFamily ? { fontFamily: o.fontFamily } : {}),
            ...(o.id === value ? { background: 'var(--accent)' } : {}),
          }}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
