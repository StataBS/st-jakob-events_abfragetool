import { collectPositions, reprojectGeometryToLv95 } from './swiss-projection'

interface StandortRow {
  standort?: string
  geo_shape?: { geometry?: { coordinates?: unknown } }
}

export interface Standort {
  name: string
  geometry: unknown
  bounds: string
}

const TTL_MS = 10 * 60 * 1000
const MIN_PADDING = 60

let cache: { at: number; data: Map<string, Standort> } | null = null

function boundsFor(geometry: { coordinates?: unknown }): string | null {
  const positions = collectPositions(geometry.coordinates)
  if (!positions.length) return null
  const xs = positions.map(([x]) => x)
  const ys = positions.map(([, y]) => y)
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const minY = Math.min(...ys)
  const maxY = Math.max(...ys)
  const pad = Math.max(MIN_PADDING, 0.25 * Math.max(maxX - minX, maxY - minY))
  return [minX - pad, minY - pad, maxX + pad, maxY + pad].map(v => Math.round(v)).join(', ')
}

export async function getStandorte(apiKey: string): Promise<Map<string, Standort>> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.data

  let url = 'https://data.bs.ch/api/explore/v2.1/catalog/datasets/100470/exports/json'
  if (apiKey) url += `?apikey=${encodeURIComponent(apiKey)}`
  const rows = await $fetch<StandortRow[]>(url)

  const data = new Map<string, Standort>()
  for (const row of rows) {
    const name = typeof row.standort === 'string' ? row.standort.trim() : ''
    const raw = row.geo_shape?.geometry
    if (!name || !raw) continue
    const geometry = reprojectGeometryToLv95(raw) as { coordinates?: unknown }
    const bounds = boundsFor(geometry)
    if (!bounds) continue
    data.set(name, { name, geometry, bounds })
  }

  cache = { at: Date.now(), data }
  return data
}
