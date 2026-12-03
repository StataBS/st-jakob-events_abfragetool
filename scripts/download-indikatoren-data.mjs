import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const PORTAL = 'https://data.bs.ch/api/explore/v2.1/catalog/datasets'
const FUSSGAENGER_URL = 'https://data-bs.ch/mobilitaet/verkehrszaehl_dashboard/data/Fussgaenger/999_daily.csv'
const FIRST_YEAR = 2025
const LAST_YEAR = new Date().getFullYear()
const YEARS = Array.from({ length: LAST_YEAR - FIRST_YEAR + 1 }, (_, i) => FIRST_YEAR + i)
const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1)
const ALLE = 'Alle Standorte'
const GROSS = "≥ 15'000"
const BESUCHER_KATEGORIEN = [
  ['klein', "< 5'000"],
  ['mittel', "5'000–14'999"],
  ['gross', GROSS],
  ['unbekannt', 'unbekannt'],
]

async function fetchDataset(id) {
  const response = await fetch(`${PORTAL}/${id}/exports/json`)
  if (!response.ok) throw new Error(`Dataset ${id}: HTTP ${response.status}`)
  return response.json()
}

async function fetchText(url) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`)
  return response.text()
}

const pad = n => String(n).padStart(2, '0')
const monthKey = m => `2000-${pad(m)}-01`
const daysInMonth = (y, m) => new Date(y, m, 0).getDate()
const round1 = v => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 'NaN')
const yearCol = y => `j${y}`

function toCsv(header, rows) {
  return [header.join(','), ...rows.map(r => header.map(h => r[h] ?? '').join(','))].join('\n') + '\n'
}

function standortSlug(name) {
  return name
    .toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
}

function eventsPerYear(events, standorte) {
  const rows = YEARS.map(y => {
    const row = { jahr: y }
    for (const s of standorte) {
      row[standortSlug(s)] = events.filter(e => e.year === y && e.standort === s).length
    }
    return row
  })
  return toCsv(['jahr', ...standorte.map(standortSlug)], rows)
}

function shareOfDaysPerMonth(events, standorte) {
  const rows = []
  for (const standort of [ALLE, ...standorte]) {
    for (const m of MONTHS) {
      const row = { monat: monthKey(m), standort }
      for (const y of YEARS) {
        const days = new Set(
          events
            .filter(e => e.year === y && e.month === m && (standort === ALLE || e.standort === standort))
            .map(e => e.datum),
        )
        row[yearCol(y)] = round1((days.size / daysInMonth(y, m)) * 100)
      }
      rows.push(row)
    }
  }
  return toCsv(['monat', 'standort', ...YEARS.map(yearCol)], rows)
}

function besucherDaysPerYear(besucher) {
  const byDate = new Map()
  const rank = new Map(BESUCHER_KATEGORIEN.map(([, label], i) => [label, i]))
  for (const b of besucher) {
    const datum = String(b.datum ?? '').slice(0, 10)
    const year = Number(datum.slice(0, 4))
    if (!YEARS.includes(year) || !rank.has(b.kategorie)) continue
    const prev = byDate.get(datum)
    if (prev === undefined || (rank.get(b.kategorie) < 3 && rank.get(b.kategorie) > rank.get(prev))) {
      byDate.set(datum, b.kategorie)
    }
  }
  const rows = YEARS.map(y => {
    const row = { jahr: y }
    for (const [col, label] of BESUCHER_KATEGORIEN) {
      row[col] = [...byDate].filter(([d, k]) => d.startsWith(String(y)) && k === label).length
    }
    return row
  })
  return toCsv(['jahr', ...BESUCHER_KATEGORIEN.map(([col]) => col)], rows)
}

function sperrungDaysPerMonth(events) {
  const rows = MONTHS.map(m => {
    const row = { monat: monthKey(m) }
    for (const y of YEARS) {
      row[yearCol(y)] = new Set(
        events.filter(e => e.year === y && e.month === m && e.sperrung).map(e => e.datum),
      ).size
    }
    return row
  })
  return toCsv(['monat', ...YEARS.map(yearCol)], rows)
}

function ticketShare(events, standorte) {
  const rows = []
  for (const standort of [ALLE, ...standorte]) {
    for (const y of YEARS) {
      const list = events.filter(e => e.year === y && (standort === ALLE || e.standort === standort))
      const mit = list.filter(e => e.ticket).length
      rows.push({
        jahr: y,
        standort,
        mit: list.length ? round1((mit / list.length) * 100) : 'NaN',
        ohne: list.length ? round1(((list.length - mit) / list.length) * 100) : 'NaN',
      })
    }
  }
  return toCsv(['jahr', 'standort', 'mit', 'ohne'], rows)
}

function extrazugPerMonth(events, standorte) {
  const rows = []
  for (const standort of [ALLE, ...standorte]) {
    for (const m of MONTHS) {
      const row = { monat: monthKey(m), standort }
      for (const y of YEARS) {
        row[yearCol(y)] = events.filter(
          e => e.year === y && e.month === m && e.extrazug && (standort === ALLE || e.standort === standort),
        ).length
      }
      rows.push(row)
    }
  }
  return toCsv(['monat', 'standort', ...YEARS.map(yearCol)], rows)
}

function pedestriansPerMonth(csv, grossDates) {
  const [header, ...lines] = csv.trim().split(/\r?\n/)
  const cols = header.split(';')
  const iDate = cols.indexOf('Date')
  const iTotal = cols.indexOf('Total')
  const perDay = new Map()
  for (const line of lines) {
    const cells = line.split(';')
    const date = cells[iDate]
    const total = Number(cells[iTotal])
    if (!date || !Number.isFinite(total)) continue
    perDay.set(date, (perDay.get(date) ?? 0) + total)
  }
  const perMonth = new Map()
  for (const [date, total] of perDay) {
    const month = `${date.slice(0, 7)}-01`
    const agg = perMonth.get(month) ?? { mit: [], ohne: [] }
    agg[grossDates.has(date) ? 'mit' : 'ohne'].push(total)
    perMonth.set(month, agg)
  }
  const mean = list => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : NaN)
  const rows = [...perMonth]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([monat, agg]) => ({
      monat,
      jahr: monat.slice(0, 4),
      mit: Number.isFinite(mean(agg.mit)) ? Math.round(mean(agg.mit)) : 'NaN',
      ohne: Number.isFinite(mean(agg.ohne)) ? Math.round(mean(agg.ohne)) : 'NaN',
    }))
  return toCsv(['monat', 'jahr', 'mit', 'ohne'], rows)
}

async function main() {
  const [rawEvents, besucher, fussgaenger] = await Promise.all([
    fetchDataset('100419'),
    fetchDataset('100418'),
    fetchText(FUSSGAENGER_URL),
  ])

  const events = rawEvents
    .map(e => {
      const datum = String(e.datum ?? '').slice(0, 10)
      return {
        datum,
        year: Number(datum.slice(0, 4)),
        month: Number(datum.slice(5, 7)),
        standort: String(e.standort ?? '').trim(),
        sperrung: e.sperrung === 'ja',
        ticket: e.ticketintegration === true,
        extrazug: Boolean(e.extrazug_text_html),
      }
    })
    .filter(e => YEARS.includes(e.year) && e.standort)

  const counts = new Map()
  for (const e of events) counts.set(e.standort, (counts.get(e.standort) ?? 0) + 1)
  const standorte = [...counts].sort((a, b) => b[1] - a[1]).map(([s]) => s)

  const grossDates = new Set(
    besucher.filter(b => b.kategorie === GROSS).map(b => String(b.datum).slice(0, 10)),
  )

  const outDir = join(process.cwd(), 'public', 'data', 'indikatoren')
  await mkdir(outDir, { recursive: true })
  const files = {
    'events-pro-jahr.csv': eventsPerYear(events, standorte),
    'anteil-tage-monat.csv': shareOfDaysPerMonth(events, standorte),
    'besucher-tage-jahr.csv': besucherDaysPerYear(besucher),
    'sperrungen-monat.csv': sperrungDaysPerMonth(events),
    'ticketintegration.csv': ticketShare(events, standorte),
    'extrazug-monat.csv': extrazugPerMonth(events, standorte),
    'fussgaenger-monat.csv': pedestriansPerMonth(fussgaenger, grossDates),
    'meta.json': `${JSON.stringify({ jahre: YEARS, standorte: standorte.map(s => ({ name: s, column: standortSlug(s) })) }, null, 2)}\n`,
  }
  for (const [name, content] of Object.entries(files)) {
    await writeFile(join(outDir, name), content, 'utf8')
    console.log(`Saved ${name}`)
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
