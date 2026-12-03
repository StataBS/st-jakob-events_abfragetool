import { withBase } from 'ufo'

const PUBLIC_MAPBS_URL = 'https://api.geo.bs.ch/mapbs-api/v1/mapbs-api.js?apikey=public_test_key'

let loading: Promise<void> | null = null

function loadModuleScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.type = 'module'
    script.crossOrigin = ''
    script.src = src
    script.onload = () => resolve()
    script.onerror = () => {
      script.remove()
      reject(new Error(`Failed to load ${src}`))
    }
    document.head.appendChild(script)
  })
}

export function loadMapBsSdk(): Promise<void> {
  if (import.meta.server) return Promise.resolve()
  if (customElements.get('map-bs')) return Promise.resolve()
  loading ??= loadModuleScript(withBase('/api/mapbs/sdk', useRuntimeConfig().app.baseURL))
    .catch(() => {
      console.warn('[mapbs] Server-Proxy fehlgeschlagen, lade SDK direkt im Browser mit public_test_key (Fallback)')
      return loadModuleScript(PUBLIC_MAPBS_URL)
    })
    .catch((error) => {
      loading = null
      throw error
    })
  return loading
}
