<script setup lang="ts">
import { useBsApi } from '~/composables/useBsApi'
import { buildVisitorTiersByDay } from '~/composables/useBesucher'
import { sortEventsByBeginn } from '~/composables/useFilters'
import {
  addYearsISO,
  normalizeISODateString,
  todayISODateString,
} from '~/composables/useDateUtils'

type EventItem = Record<string, unknown>
type ViewMode = 'tag' | 'woche' | 'jahr'

const route = useRoute()
const router = useRouter()

const MIN_YEAR = 2025
const defaultIso = todayISODateString()

/** Exact `standort` values from dataset 100419 (hyphenated where applicable).
 *  Schänzli is omitted from the filter (only a handful of 2025 events). */
const STANDORT_OPTIONS = [
  { label: 'Alle Standorte', value: '' },
  { label: 'St. Jakob-Park', value: 'St. Jakob-Park' },
  { label: 'St. Jakobshalle', value: 'St. Jakobshalle' },
  { label: 'St. Jakob-Arena', value: 'St. Jakob-Arena' },
  { label: 'Gartenbad St. Jakob', value: 'Gartenbad St. Jakob' },
  { label: 'Sportanlage St. Jakob', value: 'Sportanlage St. Jakob' },
  { label: 'Park im Grünen', value: 'Park im Grünen' },
] as const

const VALID_STANDORTE = new Set(
  STANDORT_OPTIONS.map(o => o.value).filter(Boolean),
)

function normalizeStandort(raw: unknown): string {
  const value = typeof raw === 'string' ? raw : ''
  return VALID_STANDORTE.has(value) ? value : ''
}

const selectedStandort = ref(normalizeStandort(route.query.standort))

function clampToMinYear(iso: string): string {
  const year = Number(iso.slice(0, 4))
  if (year >= MIN_YEAR) return iso
  return `${MIN_YEAR}${iso.slice(4)}`
}

const selectedDate = ref<string>(
  clampToMinYear((route.query.datum as string) || defaultIso),
)

function shiftYear(deltaYears: number) {
  const next = addYearsISO(selectedDate.value, deltaYears)
  const year = Number(next.slice(0, 4))
  if (year < MIN_YEAR) return
  selectedDate.value = next
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function syncJahresQuery(datum: string, standort: string) {
  const query = { ...route.query, datum } as Record<string, string | undefined>
  if (standort) query.standort = standort
  else delete query.standort
  router.replace({ path: '/jahresansicht', query })
}

watch(selectedDate, (d) => {
  const n = clampToMinYear(normalizeISODateString(d) || defaultIso)
  if (n !== d) {
    selectedDate.value = n
    return
  }
  syncJahresQuery(n, selectedStandort.value)
})

watch(selectedStandort, (standort) => {
  const normalized = normalizeStandort(standort)
  if (normalized !== standort) {
    selectedStandort.value = normalized
    return
  }
  syncJahresQuery(selectedDate.value, normalized)
})

/** Keep local state in sync with browser back/forward. */
watch(
  () => [route.query.datum, route.query.standort] as const,
  ([datum, standort]) => {
    const nextDate = clampToMinYear(
      normalizeISODateString((datum as string) || defaultIso) || defaultIso,
    )
    if (nextDate !== selectedDate.value) selectedDate.value = nextDate

    const nextStandort = normalizeStandort(standort)
    if (nextStandort !== selectedStandort.value) selectedStandort.value = nextStandort
  },
)

const selectedYear = computed(() => Number(selectedDate.value.slice(0, 4)))

const isStandortFiltered = computed(() => !!selectedStandort.value)

/** e.g. "2026" or "2026: St. Jakob-Park" */
const yearTitle = computed(() =>
  selectedStandort.value
    ? `${selectedYear.value}: ${selectedStandort.value}`
    : String(selectedYear.value),
)

const calendarSectionTitle = computed(() =>
  isStandortFiltered.value
    ? 'Events und Sperrungen'
    : 'Erwartete Besucherzahl und Sperrungen',
)

const { fetchEvents, fetchBesucher } = useBsApi()
const { data: eventsRaw } = await useAsyncData('events', fetchEvents, { server: false })
const { data: besucherRaw } = await useAsyncData('besucher', fetchBesucher, { server: false })

function eventIso(e: EventItem): string | null {
  const raw = e.datum_iso || e.datum || e.date
  if (!raw) return null
  const iso = String(raw).slice(0, 10)
  return /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso : null
}

/** All events in the selected year (no Standort filter). */
const allYearEvents = computed(() => {
  const year = String(selectedYear.value)
  return (eventsRaw.value || []).filter((e: EventItem) => {
    const iso = eventIso(e)
    return !!iso && iso.startsWith(`${year}-`)
  }) as EventItem[]
})

const yearEvents = computed(() => {
  const standort = selectedStandort.value
  if (!standort) return allYearEvents.value
  return allYearEvents.value.filter(e => String(e.standort ?? '') === standort)
})

const eventsByDay = computed<Record<string, EventItem[]>>(() => {
  const result: Record<string, EventItem[]> = {}
  for (const e of yearEvents.value) {
    const iso = eventIso(e)
    if (!iso) continue
    if (!result[iso]) result[iso] = []
    result[iso].push(e)
  }
  for (const iso of Object.keys(result)) {
    result[iso] = sortEventsByBeginn(result[iso] ?? [])
  }
  return result
})

/**
 * Sperrung-causing event names by day — from all Standorte in the year,
 * so markers stay visible when a different Standort is filtered.
 */
const sperrungNamesByDay = computed<Record<string, string[]>>(() => {
  const result: Record<string, string[]> = {}
  for (const e of allYearEvents.value) {
    if (e.sperrung !== 'ja') continue
    const iso = eventIso(e)
    if (!iso) continue
    const name = String(e.name ?? '').trim()
    if (!name) continue
    if (!result[iso]) result[iso] = []
    if (!result[iso].includes(name)) result[iso].push(name)
  }
  return result
})

/** Days with any event (all Standorte) — used for BesucherIcon under Standort filter. */
const anyEventsByDay = computed<Record<string, true>>(() => {
  const result: Record<string, true> = {}
  for (const e of allYearEvents.value) {
    const iso = eventIso(e)
    if (iso) result[iso] = true
  }
  return result
})

const visitorsByDay = computed(() => buildVisitorTiersByDay(besucherRaw.value))

const eventCounts = computed<Record<string, number>>(() => {
  const result: Record<string, number> = {}
  for (const [iso, list] of Object.entries(eventsByDay.value)) {
    result[iso] = list.length
  }
  return result
})

function daysInCalendarYear(year: number): number {
  const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
  return isLeap ? 366 : 365
}

const MONTHS_IN_YEAR = 12

function monthIndex(iso: string): number {
  return Number(iso.slice(5, 7)) - 1
}

const kpiEventCount = computed(() => yearEvents.value.length)
const kpiSperrungDays = computed(() => Object.keys(sperrungNamesByDay.value).length)
const kpiDaysWithEventsShare = computed(() => {
  const daysWithEvents = Object.keys(eventsByDay.value).length
  const pct = Math.round(
    (daysWithEvents / daysInCalendarYear(selectedYear.value)) * 100,
  )
  return `${pct} %`
})

/** Always Jan–Dec so empty months (e.g. Oct–Nov 2026) sit at 0 instead of stretching earlier months. */
const kpiEventSparkline = computed(() => {
  const counts = Array.from({ length: MONTHS_IN_YEAR }, () => 0)
  for (const e of yearEvents.value) {
    const iso = eventIso(e)
    if (!iso) continue
    const month = monthIndex(iso)
    if (month >= 0 && month < MONTHS_IN_YEAR) counts[month]! += 1
  }
  return counts
})

/** One point per year from 2025 through the selected year. */
const kpiDaysShareSparkline = computed(() => {
  const endYear = selectedYear.value
  const standort = selectedStandort.value
  const daysByYear = new Map<number, Set<string>>()
  for (let year = MIN_YEAR; year <= endYear; year++) {
    daysByYear.set(year, new Set())
  }

  for (const e of (eventsRaw.value || []) as EventItem[]) {
    if (standort && String(e.standort ?? '') !== standort) continue
    const iso = eventIso(e)
    if (!iso) continue
    const year = Number(iso.slice(0, 4))
    daysByYear.get(year)?.add(iso)
  }

  return Array.from({ length: endYear - MIN_YEAR + 1 }, (_, i) => {
    const year = MIN_YEAR + i
    const days = daysByYear.get(year)?.size ?? 0
    return Math.round((days / daysInCalendarYear(year)) * 100)
  })
})

const kpiDaysShareSparklineLabels = computed(() => ({
  left: String(MIN_YEAR),
  right: String(selectedYear.value),
}))

const kpiSperrungSparkline = computed(() => {
  const counts = Array.from({ length: MONTHS_IN_YEAR }, () => 0)
  for (const iso of Object.keys(sperrungNamesByDay.value)) {
    const month = monthIndex(iso)
    if (month >= 0 && month < MONTHS_IN_YEAR) counts[month]! += 1
  }
  return counts
})

const VISITOR_LEGEND = [
  { class: 'bg-blue-300', label: "unter 5'000" },
  { class: 'bg-blue-500', label: "5'000 bis 14'999" },
  { class: 'bg-blue-700', label: "15'000 und mehr" },
  { class: 'bg-gray-50', label: 'keine Veranstaltung' },
  { class: 'bg-gray-300', label: 'Besucherzahl unbekannt' },
] as const

const STANDORT_LEGEND = [
  { class: 'bg-yellow-300', label: 'Veranstaltung' },
  { class: 'bg-gray-50', label: 'keine Veranstaltung' },
] as const

const legendItems = computed(() =>
  isStandortFiltered.value ? STANDORT_LEGEND : VISITOR_LEGEND,
)

function onSwitch(to: ViewMode) {
  if (to === 'tag') {
    router.push({ path: '/tagesansicht', query: { datum: selectedDate.value } })
  } else if (to === 'woche') {
    router.push({ path: '/wochenansicht', query: { datum: selectedDate.value } })
  }
}
</script>

<template>
  <AppHeader
      viewMode="jahr"
      v-model="selectedDate"
      :event-counts="eventCounts"
      @switchView="onSwitch"
      @shift="shiftYear"
  />

  <div class="container">
    <div class="mt-40 mb-20">
      <div class="flex items-center gap-5 mb-30">
        <h2 class="section-title whitespace-nowrap">
          {{ yearTitle }}
        </h2>
        <StandortMapHover v-if="selectedStandort" :name="selectedStandort" />
      </div>
      <div class="max-w-[360px]">
        <DropdownSelect
            v-model="selectedStandort"
            label="Filter"
            :options="[...STANDORT_OPTIONS]"
        >
          <template #label>
            <MaskIcon src="/icons/funnel.svg" class="w-20 h-20 shrink-0" />
            Filter
          </template>
        </DropdownSelect>
      </div>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-20 mb-40">
      <KPICard
          title="Anzahl Events"
          :value="kpiEventCount"
          :sparkline="kpiEventSparkline"
      />
      <KPICard
          title="Anteil Tage pro Jahr mit Events"
          :value="kpiDaysWithEventsShare"
          :sparkline="kpiDaysShareSparkline"
          :sparkline-label-left="kpiDaysShareSparklineLabels.left"
          :sparkline-label-right="kpiDaysShareSparklineLabels.right"
      />
      <KPICard
          title="Anzahl Tage mit Sperrungen"
          :value="kpiSperrungDays"
          :sparkline="kpiSperrungSparkline"
      />
    </div>

    <section class="mb-40">
      <h2 class="section-title mt-0 mb-20">
        {{ calendarSectionTitle }}
      </h2>

      <div class="year-calendar-legend" role="list">
        <div class="year-calendar-legend__row">
          <span
              v-for="item in legendItems"
              :key="item.label"
              class="year-calendar-legend__item"
              role="listitem"
          >
            <span class="year-calendar-legend__swatch" :class="item.class" aria-hidden="true" />
            {{ item.label }}
          </span>
        </div>
        <div class="year-calendar-legend__row">
          <span class="year-calendar-legend__item" role="listitem">
            <span
                class="year-calendar-legend__swatch year-calendar-legend__swatch--sperrung"
                aria-hidden="true"
            />
            Sperrung
          </span>
        </div>
      </div>

      <YearCalendar
          :year="selectedYear"
          :events-by-day="eventsByDay"
          :visitor-tiers-by-day="visitorsByDay"
          :fill-mode="isStandortFiltered ? 'event' : 'visitor'"
          :sperrung-names-by-day="sperrungNamesByDay"
          :any-events-by-day="anyEventsByDay"
      />
    </section>

    <div class="mt-40 mb-30 text-gray-700">
      Es kann jederzeit kurzfristig zu Änderungen bei den Events und Sperrungen kommen.<br />
      Je kurzfristiger die Abfrage vor der Veranstaltung getätigt wird, desto verlässlicher ist die Angabe.
    </div>
  </div>

  <hr class="h-[4px] border-none bg-green-600" />
  <SiteFooter />
</template>
