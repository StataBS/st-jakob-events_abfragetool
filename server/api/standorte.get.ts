import { getStandorte } from '../utils/standorte'

export default defineEventHandler(async (event) => {
  const key = String(useRuntimeConfig(event).bsApiKey || '').trim()
  const standorte = await getStandorte(key)

  setHeader(event, 'Cache-Control', 'public, max-age=300')
  return Object.fromEntries(
    [...standorte.values()].map(s => [s.name, { bounds: s.bounds }]),
  )
})
