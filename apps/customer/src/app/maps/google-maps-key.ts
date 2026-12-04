export function googleMapsApiKey(env: { VITE_GOOGLE_MAPS_API_KEY?: string } = import.meta.env): string | undefined {
  const value = env.VITE_GOOGLE_MAPS_API_KEY
  if (typeof value !== 'string') return undefined
  const key = value.trim()
  return key.length > 0 ? key : undefined
}
