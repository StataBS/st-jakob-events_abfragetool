export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const secretKey = String(config.mapbsApiKey || '').trim()
  const key = secretKey || 'public_test_key'
  const keyLabel = secretKey
    ? 'geheimer Key (NUXT_MAPBS_API_KEY)'
    : 'public_test_key (NUXT_MAPBS_API_KEY nicht gesetzt)'
  const upstream = `https://api.geo.bs.ch/mapbs-api/v1/mapbs-api.js?apikey=${encodeURIComponent(key)}`

  const response = await fetch(upstream, { signal: AbortSignal.timeout(5000) }).catch((error) => {
    console.error(`[mapbs] Server-Proxy: api.geo.bs.ch nicht erreichbar mit ${keyLabel}:`, error?.name ?? error)
    throw createError({
      statusCode: 502,
      statusMessage: `MapBS SDK upstream unreachable (${error?.name ?? 'error'})`,
    })
  })
  if (!response.ok) {
    console.error(`[mapbs] Server-Proxy: api.geo.bs.ch antwortet ${response.status} mit ${keyLabel}`)
    throw createError({
      statusCode: response.status,
      statusMessage: `MapBS SDK upstream failed (${response.status})`,
    })
  }

  const body = await response.text()
  setHeader(event, 'content-type', response.headers.get('content-type') || 'text/javascript; charset=utf-8')
  setHeader(event, 'cache-control', 'public, max-age=3600')
  return `console.info(${JSON.stringify(`[mapbs] SDK via Server-Proxy, ${keyLabel}`)});\n${body}`
})
