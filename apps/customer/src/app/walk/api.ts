export const DEFAULT_API_BASE_URL = 'http://127.0.0.1:8787'
export const isStaging = import.meta.env.VITE_ANIMAL_HELPER_STAGING === '1'
export const interactionHistoryEnabled = isStaging || import.meta.env.VITE_CASE_INTERACTION_HISTORY_ENABLED === '1'
export const apiCredentials = isStaging ? 'same-origin' : 'omit'

export function apiBaseUrl(env: ImportMetaEnv = import.meta.env): string {
  if (env.VITE_ANIMAL_HELPER_STAGING === '1') return ''
  const value = env.VITE_API_BASE_URL
  if (typeof value === 'string' && value.length > 0) return value.replace(/\/+$/, '')
  if (env.DEV) return ''
  return DEFAULT_API_BASE_URL
}
