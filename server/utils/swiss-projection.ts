export function wgs84ToLv95(lon: number, lat: number): [number, number] {
  const phi = (lat * 3600 - 169028.66) / 10000
  const lambda = (lon * 3600 - 26782.5) / 10000

  const phi2 = phi * phi
  const phi3 = phi2 * phi
  const lambda2 = lambda * lambda
  const lambda3 = lambda2 * lambda

  const east =
    2600072.37 +
    211455.93 * lambda -
    10938.51 * lambda * phi -
    0.36 * lambda * phi2 -
    44.54 * lambda3

  const north =
    1200147.07 +
    308807.95 * phi +
    3745.25 * lambda2 +
    76.63 * phi2 -
    194.56 * lambda2 * phi +
    119.79 * phi3

  return [east, north]
}

export function reprojectCoordinates(coords: unknown): unknown {
  if (!Array.isArray(coords)) return coords
  if (typeof coords[0] === 'number' && typeof coords[1] === 'number') {
    return wgs84ToLv95(coords[0], coords[1])
  }
  return coords.map((c) => reprojectCoordinates(c))
}

export function reprojectGeometryToLv95(geometry: unknown): unknown {
  if (!geometry || typeof geometry !== 'object') return geometry
  const g = geometry as { coordinates?: unknown; geometries?: unknown }
  if (Array.isArray(g.geometries)) {
    return { ...g, geometries: g.geometries.map((sub) => reprojectGeometryToLv95(sub)) }
  }
  if (g.coordinates !== undefined) {
    return { ...g, coordinates: reprojectCoordinates(g.coordinates) }
  }
  return geometry
}

export function collectPositions(coords: unknown, out: [number, number][] = []): [number, number][] {
  if (!Array.isArray(coords)) return out
  if (typeof coords[0] === 'number' && typeof coords[1] === 'number') {
    out.push([coords[0], coords[1]])
    return out
  }
  for (const c of coords) collectPositions(c, out)
  return out
}
