import { getStandorte } from '../../utils/standorte'

export default defineEventHandler(async (event) => {
  const key = String(useRuntimeConfig(event).bsApiKey || '').trim()
  const name = String(getQuery(event).name ?? '').trim()
  const standort = (await getStandorte(key)).get(name)

  setHeader(event, 'Content-Type', 'application/json; charset=utf-8')
  setHeader(event, 'Cache-Control', 'public, max-age=300')
  return {
    type: 'FeatureCollection',
    features: standort
      ? [{ type: 'Feature', geometry: standort.geometry, properties: { standort: standort.name } }]
      : [],
  }
})
