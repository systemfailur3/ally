export type ChatMsg = {
  from: 'me' | 'ally'
  text: string
  streaming?: boolean
  provider?: string
  /** providers that failed before this one answered */
  skipped?: string[]
  error?: boolean
}
