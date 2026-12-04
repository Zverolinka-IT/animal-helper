type MapsNamespace = {
  importLibrary: (name: string) => Promise<Record<string, unknown>>
}

type MapsHost = Window & {
  google?: { maps?: MapsNamespace }
  gm_authFailure?: () => void
}

let loading: Promise<MapsNamespace> | undefined

export function loadGoogleMaps(key: string): Promise<MapsNamespace> {
  const host = window as MapsHost
  if (host.google?.maps?.importLibrary) return Promise.resolve(host.google.maps)
  loading ??= inject(key).then(() => {
    const maps = (window as MapsHost).google?.maps
    if (!maps?.importLibrary) throw new Error('Google Maps did not start')
    return maps
  })
  return loading
}

function inject(key: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const callback = `__zverolinkaMaps${Date.now()}`
    const host = window as unknown as MapsHost & Record<string, unknown>
    host[callback] = () => {
      delete host[callback]
      resolve()
    }
    const script = document.createElement('script')
    const params = new URLSearchParams({
      key,
      v: 'weekly',
      language: 'sk',
      region: 'SK',
      loading: 'async',
      callback
    })
    script.src = `https://maps.googleapis.com/maps/api/js?${params}`
    script.async = true
    script.onerror = () => {
      delete host[callback]
      loading = undefined
      reject(new Error('Google Maps failed to load'))
    }
    document.head.append(script)
  })
}
