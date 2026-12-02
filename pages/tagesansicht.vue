<script setup lang="ts">
import { useBsApi } from '~/composables/useBsApi'
import {
  besucherTierForDay,
  buildVisitorTiersByDay,
} from '~/composables/useBesucher'
import { useFilters } from '~/composables/useFilters'
import {
  addDaysISO,
  normalizeISODateString,
  parseISO,
  todayISODateString,
} from '~/composables/useDateUtils'

const route = useRoute()
const router = useRouter()

// date param (default today, local calendar date)
const defaultIso = todayISODateString()
const selectedDate = ref<string>((route.query.datum as string) || defaultIso)

// shift by +/- N days (used by AppHeader arrows)
function shiftDay(delta: number) {
  selectedDate.value = addDaysISO(selectedDate.value, delta)
}

// normalize + reflect in query
watch(selectedDate, (d) => {
  const n = normalizeISODateString(d) || defaultIso
  if (n !== d) selectedDate.value = n
  router.replace({ path: '/tagesansicht', query: { ...route.query, datum: n } })
})

// fetch
const { fetchEvents, fetchBesucher, fetchAnreise, fetchTimedInfo } = useBsApi()
const { data: eventsRaw }  = await useAsyncData('events', fetchEvents,  { server: false })
const { data: besucherRaw } = await useAsyncData('besucher', fetchBesucher, { server: false })
const { data: anreiseRaw } = await useAsyncData('anreise', fetchAnreise,  { server: false })
const { data: infoTRaw }   = await useAsyncData('infoT',  fetchTimedInfo,  { server: false })

// count events per ISO date (ADAPT field name!)
const eventCounts = computed<Record<string, number>>(() => {
  const result: Record<string, number> = {}
  const src = eventsRaw.value || []

  for (const e of src) {
    // IMPORTANT: use the REAL date field from your API here:
    // e.datum, e.datum_iso, e.startdatum, whatever it is
    const raw = e.datum_iso || e.datum || e.date
    if (!raw) continue

    const iso = String(raw).slice(0, 10) // 'YYYY-MM-DD'
    if (!iso.match(/^\d{4}-\d{2}-\d{2}$/)) continue

    result[iso] = (result[iso] || 0) + 1
  }

  return result
})

// filters
const { filterEventsByDate, filterTimedInfoCoveringDate } = useFilters()
const events = computed(() => filterEventsByDate(eventsRaw.value || [], selectedDate.value))
const timedInfosForDay = computed(() => filterTimedInfoCoveringDate(infoTRaw.value || [], selectedDate.value))

const visitorsByDay = computed(() => buildVisitorTiersByDay(besucherRaw.value))
const besucherTier = computed(() =>
  besucherTierForDay(
    events.value.length > 0,
    visitorsByDay.value[selectedDate.value],
  ),
)

// warning names
const warningNames = computed<string[]>(() => {
  const names = new Set((events.value || []).filter((e:any) => e.sperrung === 'ja').map((e:any) => e.name))
  return Array.from(names)
})

// info texts
const infoTexts = computed<string[]>(() => {
  const set = new Set((events.value || []).map((e:any) => (e.info_text_html || '').trim()).filter(Boolean))
  return Array.from(set)
})

const extrazugTexts = computed<string[]>(() => {
  const set = new Set((events.value || []).map((e:any) => (e.extrazug_text_html || '').trim()).filter(Boolean))
  return Array.from(set)
})

// transport + recommendation
const activeTransport = ref<'Velo'|'Bus'|'Tram'|'Zug'|'Auto'|'Barrierefrei'>('Velo')
const anreiseItem = computed(() => {
  const data = anreiseRaw.value || []
  const hasSperrung = (events.value || []).some((e:any) => e.sperrung === 'ja')
  const hasZusatzpp = (events.value || []).some((e:any) => e.zusatzpp === true)
  return data.find((it:any) =>
      it.verkehrsmittel === activeTransport.value &&
      it.sperrung === hasSperrung &&
      (activeTransport.value !== 'Auto' || it.zusatzpp === hasZusatzpp)
  )
})

const anreiseHtml = computed(() =>
    injectSbbDayParam(anreiseItem.value?.text_html, selectedDate.value),
)

const iconUrl = (file: string) => `icons/${file}`
const iconFileByTransport = {
  Velo: 'bicycle.svg', Bus: 'bus.svg', Tram: 'tram.svg',
  Zug: 'train.svg', Auto: 'car.svg', Barrierefrei: 'accessibility-sign.svg',
} as const
const iconSrcMap = computed<Record<string, string>>(
    () => Object.fromEntries(Object.entries(iconFileByTransport).map(([k,f]) => [k, iconUrl(f)]))
)

// label like "Montag, 10.11.2025"
const dayLabel = computed(() =>
  (parseISO(selectedDate.value) ?? new Date()).toLocaleDateString('de-CH', {
    weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric',
  }),
)

// switch handler (go to Wochenansicht / Jahresansicht)
function onSwitch(to: 'tag'|'woche'|'jahr') {
  if (to === 'woche') {
    router.push({ path: '/wochenansicht', query: { datum: selectedDate.value } })
  } else if (to === 'jahr') {
    router.push({ path: '/jahresansicht', query: { datum: selectedDate.value } })
  }
}
</script>

<template>
  <AppHeader
      viewMode="tag"
      v-model="selectedDate"
      :event-counts="eventCounts"
      @switchView="onSwitch"
      @shift="shiftDay"
  />

  <div class="container">
    <div class="mt-40 mb-40">
      <div class="flex items-center gap-10 min-w-0 mb-10">
        <h2 class="section-title whitespace-nowrap">
          {{ dayLabel }}
        </h2>
        <BesucherIcon :tier="besucherTier" />
      </div>
      <EventsTable v-if="events.length" :items="events" />
      <NoEvents v-else />
    </div>

    <WarningBox :names="warningNames" />
    <InfoBox :htmlBlocks="infoTexts" />
    <InfoBox :htmlBlocks="extrazugTexts" title="Extrazug" icon-mask="/icons/train.svg" />
    <TimedInfoBox :items="timedInfosForDay" />

    <h2 class="section-title mt-40 mb-20">Anreiseempfehlungen</h2>
    <TransportTabs v-model="activeTransport" :icon-src-map="iconSrcMap" />

    <RecommendationBox
        :title="`${activeTransport}`"
        :html="anreiseHtml"
        :images="anreiseItem?.bildquellen"
        :alts="anreiseItem?.alt_texte"
        :icon-src="iconSrcMap[activeTransport]"
    />

    <div class="mt-40 mb-30 text-gray-700">
      Es kann jederzeit kurzfristig zu Änderungen bei den Events und Sperrungen kommen.<br />
      Je kurzfristiger die Abfrage vor der Veranstaltung getätigt wird, desto verlässlicher ist die Angabe.
    </div>
  </div>

  <hr class="h-[4px] border-none bg-green-600" />
  <SiteFooter />
</template>
