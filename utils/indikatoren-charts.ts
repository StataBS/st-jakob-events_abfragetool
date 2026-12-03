type ChartConfig = Record<string, unknown>

export type IndikatorenMeta = {
  jahre: number[]
  standorte: { name: string; column: string }[]
}

export type Indikator = {
  id: string
  title: string
  file: string
  textId: string
  rawUrl: string
  config: ChartConfig
}

const ALLE = 'Alle Standorte'
const PAST_YEAR = '#bababa'

const EVENTS_RAW = 'https://data.bs.ch/explore/assets/100419/view/'
const BESUCHER_RAW = 'https://data.bs.ch/explore/assets/100418/view/'
const FUSSGAENGER_RAW = 'https://data.bs.ch/explore/assets/100013/view/?page=1&refine=zst_id%3A999'


const SERIES_COLORS = [
  'green-500', 'blue-500', 'purple-500', 'peche-500', 'bordeau-500',
  'green-300', 'blue-300', 'purple-300', 'peche-300', 'bordeau-300',
]

const unit = (u: string) => `\u00a0${u}`

const monthAxis = {
  column: 'monat',
  scaleType: 'time' as const,
  dateParsing: '%Y-%m-%d',
  dateFormat: '%b',
}

function yearSeries(jahre: number[]) {
  const latest = jahre[jahre.length - 1]
  return jahre.map(j => ({
    column: `j${j}`,
    label: String(j),
    color: j === latest ? 'green-600' : PAST_YEAR,
  }))
}

function standortFilter(meta: IndikatorenMeta) {
  return {
    type: 'dropdown' as const,
    filterMode: 'row' as const,
    column: 'standort',
    label: 'Standort',
    options: [ALLE, ...meta.standorte.map(s => s.name)],
    defaultValue: ALLE,
  }
}

export function buildIndikatoren(meta: IndikatorenMeta): Indikator[] {
  const latestYear = String(meta.jahre[meta.jahre.length - 1])

  return [
    {
      id: 'events-pro-jahr',
      title: 'Wie viele Events finden im Raum St. Jakob statt?',
      file: 'events-pro-jahr.csv',
      textId: 'indikatoren.events_pro_jahr.text',
      rawUrl: EVENTS_RAW,
      config: {
        type: 'area',
        xAxis: { column: 'jahr', scaleType: 'linear', format: 'd' },
        yAxis: { column: 'anzahl', scaleType: 'linear', format: ',.0f', unit: '' },
        series: meta.standorte.map((s, i) => ({
          column: s.column,
          label: s.name,
          color: SERIES_COLORS[i % SERIES_COLORS.length],
        })),
        unit: unit('Events'),
        legend: { show: true, mark: 'swatch', position: 'above' },
      },
    },
    {
      id: 'anteil-tage',
      title: 'Wie hoch ist der Anteil der Tage mit Events im Raum St. Jakob pro Monat?',
      file: 'anteil-tage-monat.csv',
      textId: 'indikatoren.anteil_tage.text',
      rawUrl: EVENTS_RAW,
      config: {
        type: 'line',
        xAxis: monthAxis,
        yAxis: { column: 'anteil', scaleType: 'linear', format: '.0f', min: 0, max: 100 },
        series: yearSeries(meta.jahre),
        filters: [standortFilter(meta)],
        unit: '%',
        legend: { show: true, mark: 'line', position: 'above' },
      },
    },
    {
      id: 'besucher',
      title: 'An wie vielen Tagen im Jahr ist eine grosse Besucherzahl im Raum St. Jakob zu erwarten?',
      file: 'besucher-tage-jahr.csv',
      textId: 'indikatoren.besucher.text',
      rawUrl: BESUCHER_RAW,
      config: {
        type: 'area',
        xAxis: { column: 'jahr', scaleType: 'linear', format: 'd' },
        yAxis: { column: 'tage', scaleType: 'linear', format: ',.0f', unit: '' },
        series: [
          { column: 'klein', label: "Besucherzahl < 5'000", color: 'blue-300' },
          { column: 'mittel', label: "Besucherzahl 5'000–14'999", color: 'blue-500' },
          { column: 'gross', label: "Besucherzahl ≥ 15'000", color: 'blue-700' },
          { column: 'unbekannt', label: 'Besucherzahl unbekannt', color: PAST_YEAR },
        ],
        unit: unit('Tage'),
        legend: { show: true, mark: 'swatch', position: 'above' },
      },
    },
    {
      id: 'sperrungen',
      title: 'An wie vielen Tagen pro Monat wird der Raum St. Jakob gesperrt?',
      file: 'sperrungen-monat.csv',
      textId: 'indikatoren.sperrungen.text',
      rawUrl: EVENTS_RAW,
      config: {
        type: 'line',
        xAxis: monthAxis,
        yAxis: { column: 'tage', scaleType: 'linear', format: ',.0f', min: 0, unit: '' },
        series: yearSeries(meta.jahre),
        unit: unit('Tage'),
        legend: { show: true, mark: 'line', position: 'above' },
      },
    },
    {
      id: 'ticketintegration',
      title: 'Wie gross ist der Anteil der Events im Raum St. Jakob mit einer TNW-Ticketintegration?',
      file: 'ticketintegration.csv',
      textId: 'indikatoren.ticketintegration.text',
      rawUrl: EVENTS_RAW,
      config: {
        type: 'bar',
        stacked: true,
        xAxis: { column: 'jahr', scaleType: 'band' },
        yAxis: { column: 'anteil', scaleType: 'linear', format: '.0f', min: 0, max: 100 },
        series: [
          { column: 'mit', label: 'Mit Ticketintegration', color: 'green-500' },
          { column: 'ohne', label: 'Ohne Ticketintegration', color: PAST_YEAR },
        ],
        filters: [standortFilter(meta)],
        unit: '%',
        legend: { show: true, mark: 'swatch', position: 'above' },
      },
    },
    {
      id: 'extrazug',
      title: 'Bei wie vielen Veranstaltungen fährt ein Extrazug?',
      file: 'extrazug-monat.csv',
      textId: 'indikatoren.extrazug.text',
      rawUrl: EVENTS_RAW,
      config: {
        type: 'line',
        xAxis: monthAxis,
        yAxis: { column: 'anzahl', scaleType: 'linear', format: ',.0f', min: 0, unit: '' },
        series: yearSeries(meta.jahre),
        filters: [standortFilter(meta)],
        unit: unit('Events'),
        legend: { show: true, mark: 'line', position: 'above' },
      },
    },
    {
      id: 'fussgaenger',
      title: 'Wie viele Fussgänger queren die Brücke über die Brüglingerstrasse bei Grossevent?',
      file: 'fussgaenger-monat.csv',
      textId: 'indikatoren.fussgaenger.text',
      rawUrl: FUSSGAENGER_RAW,
      config: {
        type: 'line',
        xAxis: { column: 'monat', scaleType: 'time', dateParsing: '%Y-%m-%d', dateFormat: '%b' },
        yAxis: { column: 'personen', scaleType: 'linear', format: ',.0f', min: 0, unit: '' },
        series: [
          { column: 'mit', label: 'Mit Grossevent', color: 'green-600' },
          { column: 'ohne', label: 'Ohne Grossevent', color: PAST_YEAR },
        ],
        filters: [{
          type: 'dropdown',
          filterMode: 'row',
          column: 'jahr',
          label: 'Jahr',
          options: meta.jahre.map(String),
          defaultValue: latestYear,
        }],
        unit: unit('Personen'),
        legend: { show: true, mark: 'line', position: 'above' },
      },
    },
  ]
}
