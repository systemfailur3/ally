import { useEffect, useState, useCallback } from 'react'
import { coreFetch } from '../../core'

interface MemItem {
  id: string
  text: string
  kind: string
  ts: number
  meta?: Record<string, unknown>
}

const KIND_COLOR: Record<string, string> = {
  fact:    'text-sky-600 dark:text-sky-300',
  pref:    'text-violet-600 dark:text-violet-300',
  project: 'text-emerald-600 dark:text-emerald-300',
  note:    'text-amber-600 dark:text-amber-300',
  event:   'text-rose-600 dark:text-rose-300',
}

function formatTs(ts: number): string {
  if (!ts) return ''
  const d = new Date(ts * 1000)
  const today = new Date()
  const sameDay = d.toDateString() === today.toDateString()
  const time = d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
  if (sameDay) return `today · ${time}`
  return `${d.toLocaleDateString()} · ${time}`
}

export function MemoryWorkspace() {
  const [items, setItems] = useState<MemItem[]>([])
  const [count, setCount] = useState(0)
  const [filter, setFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await coreFetch('/memory')
      if (!res.ok) throw new Error(`core answered ${res.status}`)
      const mem = await res.json()
      setItems(mem.items || [])
      setCount(mem.count || 0)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
    const t = setInterval(load, 5000)
    return () => clearInterval(t)
  }, [load])

  const filtered = filter.trim()
    ? items.filter((i) => i.text.toLowerCase().includes(filter.toLowerCase()) || i.kind.includes(filter.toLowerCase()))
    : items

  const onDelete = async (id: string) => {
    try {
      await coreFetch(`/memory/${id}`, { method: 'DELETE' })
      setItems((prev) => prev.filter((i) => i.id !== id))
      setCount((c) => Math.max(0, c - 1))
    } catch {}
  }

  return (
    <div className="h-full overflow-y-auto scrollbar-px p-6">
      <header className="flex items-baseline gap-4 mb-4">
        <h2 className="text-3xl font-pixel font-semibold text-slate-800 dark:text-slate-100">MEMORY</h2>
        <span className="px-terminal text-sm text-slate-500">
          {count} fact{count === 1 ? '' : 's'} · recalled by meaning, added automatically from chats
        </span>
        <button onClick={load} className="ml-auto px-btn-ghost px-2 py-0.5 text-xs">↻ refresh</button>
      </header>

      <input
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        placeholder="filter by text or kind…"
        className="px-input w-full max-w-xl px-3 py-1.5 text-sm mb-4"
      />

      {error && (
        <div className="px-card p-3 text-rose-600 dark:text-rose-300 text-sm mb-4">
          ⚠ {error}. Is the core running?
        </div>
      )}

      {loading && items.length === 0 && (
        <div className="px-terminal text-slate-500">&gt; loading…</div>
      )}

      {!loading && filtered.length === 0 && (
        <div className="px-terminal text-slate-500 py-8 text-center">
          &gt; nothing remembered yet. Talk to Ally and facts will show up here on their own.
        </div>
      )}

      <div className="space-y-2 max-w-3xl">
        {filtered.map((m) => (
          <div key={m.id} className="px-card p-3 flex gap-3 items-start group">
            <span className={`px-terminal text-xs ${KIND_COLOR[m.kind] ?? 'text-slate-500'} min-w-[70px] uppercase`}>
              {m.kind}
            </span>
            <div className="flex-1">
              <div className="text-slate-800 dark:text-slate-100 font-pixel">{m.text}</div>
              <div className="px-terminal text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {formatTs(m.ts)}
                {m.meta?.source ? ` · ${m.meta.source}` : ''}
              </div>
            </div>
            <button
              onClick={() => onDelete(m.id)}
              className="opacity-0 group-hover:opacity-100 px-2 py-1 text-xs text-rose-600 dark:text-rose-300 hover:text-rose-800 transition"
              title="delete"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
