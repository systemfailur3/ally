/**
 * Where the core lives and how to authenticate to it.
 *
 * In Electron the token comes from the main process (it reads ~/.ally/token).
 * In a plain browser during development it can be passed as VITE_ALLY_TOKEN.
 */
export const CORE_HTTP = 'http://127.0.0.1:8765'

let cached: string | null = null

export async function getToken(): Promise<string> {
  if (cached) return cached
  const fromElectron = await window.ally?.getToken?.()
  cached = fromElectron || import.meta.env.VITE_ALLY_TOKEN || ''
  return cached
}

export async function wsUrl(): Promise<string> {
  return `ws://127.0.0.1:8765/ws?token=${encodeURIComponent(await getToken())}`
}

export async function coreFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers)
  headers.set('x-ally-token', await getToken())
  return fetch(`${CORE_HTTP}${path}`, { ...init, headers })
}

export type ProviderStatus = { tier: string; model: string; available: boolean; ttft_ms: number | null }
export type Providers = Record<string, ProviderStatus>
