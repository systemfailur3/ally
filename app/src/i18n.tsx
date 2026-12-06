/**
 * Minimal i18n on React context: English, German, Ukrainian, Russian.
 * Usage: const { t } = useLang(); t('chat.empty')
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

export type Lang = 'ru' | 'en' | 'de' | 'uk'

export const LANG_LABELS: Record<Lang, string> = {
  en: 'EN',
  de: 'DE',
  uk: 'UA',
  ru: 'RU',
}

type Dict = Record<Lang, string>
const S: Record<string, Dict> = {
  // settings
  'settings.title':         { ru: 'НАСТРОЙКИ',      en: 'SETTINGS',         de: 'EINSTELLUNGEN',     uk: 'НАЛАШТУВАННЯ' },
  'settings.section.view':  { ru: 'вид',            en: 'view',             de: 'ansicht',           uk: 'вигляд' },
  'settings.section.voice': { ru: 'голос',          en: 'voice',            de: 'stimme',            uk: 'голос' },
  'settings.section.brain': { ru: 'мозг',           en: 'brain',            de: 'gehirn',            uk: 'мозок' },
  'settings.section.data':  { ru: 'данные',         en: 'data',             de: 'daten',             uk: 'дані' },
  'settings.section.about': { ru: 'о программе',    en: 'about',            de: 'über',              uk: 'про програму' },
  'settings.theme':         { ru: 'тема',           en: 'theme',            de: 'thema',             uk: 'тема' },
  'settings.theme.light':   { ru: 'СВЕТЛАЯ',        en: 'LIGHT',            de: 'HELL',              uk: 'СВІТЛА' },
  'settings.theme.dark':    { ru: 'ТЁМНАЯ',         en: 'DARK',             de: 'DUNKEL',            uk: 'ТЕМНА' },
  'settings.scale':         { ru: 'размер UI',      en: 'UI size',          de: 'UI-Größe',          uk: 'розмір UI' },
  'settings.lang':          { ru: 'язык',           en: 'language',         de: 'sprache',           uk: 'мова' },
  'settings.stt':           { ru: 'STT модель',     en: 'STT model',        de: 'STT-Modell',        uk: 'STT модель' },
  'settings.device':        { ru: 'устройство',     en: 'device',           de: 'gerät',             uk: 'пристрій' },
  'settings.tts':           { ru: 'TTS',            en: 'TTS',              de: 'TTS',               uk: 'TTS' },
  'settings.provider':      { ru: 'провайдер',      en: 'provider',         de: 'Anbieter',          uk: 'провайдер' },
  'settings.chat':          { ru: 'чат',            en: 'chat',             de: 'Chat',              uk: 'чат' },
  'settings.clear':         { ru: 'ОЧИСТИТЬ',       en: 'CLEAR',            de: 'LÖSCHEN',           uk: 'ОЧИСТИТИ' },
  'settings.version':       { ru: 'версия',         en: 'version',          de: 'version',           uk: 'версія' },
  'settings.soon':          { ru: 'скоро',          en: 'soon',             de: 'bald',              uk: 'скоро' },

  // chat
  'chat.placeholder':       { ru: 'спроси что-нибудь у ally…', en: 'ask ally anything…',         de: 'frag ally etwas…',                 uk: 'запитай ally про щось…' },
  'chat.empty':             { ru: '> привет, я Ally. чем помочь?', en: '> hi, I am Ally. how can I help?', de: '> hallo, ich bin Ally. wie kann ich helfen?', uk: '> привіт, я Ally. чим допомогти?' },
  'chat.emptyHint':         { ru: '> mic снизу или Space для голоса', en: '> mic below or Space for voice', de: '> Mikro unten oder Leertaste für Sprache', uk: '> мікрофон знизу або Space для голосу' },

  // voice
  'voice.idle':             { ru: 'ЖДУ',        en: 'IDLE',          de: 'BEREIT',           uk: 'ОЧІКУЮ' },
  'voice.listening':        { ru: 'СЛУШАЮ…',    en: 'LISTENING…',    de: 'HÖRE…',            uk: 'СЛУХАЮ…' },
  'voice.transcribing':     { ru: 'РАСПОЗНАЮ…', en: 'TRANSCRIBING…', de: 'TRANSKRIBIERE…',   uk: 'РОЗПІЗНАЮ…' },
  'voice.noConn':           { ru: 'НЕТ СВЯЗИ',  en: 'NO CONNECTION', de: 'KEINE VERBINDUNG', uk: 'НЕМАЄ ЗВʼЯЗКУ' },
  'voice.holdSpace':        { ru: 'удерживай', en: 'hold',          de: 'halten',           uk: 'утримуй' },
  'voice.last':             { ru: 'ПОСЛЕДНЕЕ', en: 'LAST',          de: 'LETZTES',          uk: 'ОСТАННЄ' },

  // status
  'status.online':          { ru: 'ONLINE',  en: 'ONLINE',  de: 'ONLINE',  uk: 'ONLINE' },
  'status.offline':         { ru: 'OFFLINE', en: 'OFFLINE', de: 'OFFLINE', uk: 'OFFLINE' },

  // placeholder workspace
  'soon.title':             { ru: 'скоро', en: 'soon', de: 'bald', uk: 'незабаром' },
  'soon.subtitle':          { ru: '> ally здесь ещё спит — разбуди её, реализовав этот этап', en: '> ally sleeps here — wake her up by building this stage', de: '> ally schläft hier — weck sie auf, indem du dieses Stadium baust', uk: '> ally тут спить — розбуди її, побудувавши цей етап' },

  // sidebar tooltip suffix
}

interface LangCtxValue {
  lang: Lang
  setLang: (l: Lang) => void
  t: (key: string) => string
}

const LangCtx = createContext<LangCtxValue>({
  lang: 'ru',
  setLang: () => {},
  t: (k) => k,
})

export function useLang(): LangCtxValue {
  return useContext(LangCtx)
}

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => {
    let v: string | null = null
    try { v = localStorage.getItem('ally-lang') } catch { /* storage disabled */ }
    return (v === 'en' || v === 'de' || v === 'uk' || v === 'ru' ? v : 'en') as Lang
  })

  useEffect(() => {
    try { localStorage.setItem('ally-lang', lang) } catch {}
    document.documentElement.lang = lang
  }, [lang])

  const t = useCallback((key: string) => S[key]?.[lang] ?? S[key]?.en ?? key, [lang])
  const value = useMemo(() => ({ lang, setLang, t }), [lang, t])

  return <LangCtx.Provider value={value}>{children}</LangCtx.Provider>
}
