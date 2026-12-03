<script setup lang="ts">
import { buildIndikatoren, type IndikatorenMeta } from '~/utils/indikatoren-charts'
import { todayISODateString } from '~/composables/useDateUtils'

type ViewMode = 'tag' | 'woche' | 'jahr' | 'indikatoren'

const router = useRouter()
const selectedDate = ref(todayISODateString())

const { data: texte, error: texteError } = await useAsyncData('indikatoren-texte', () =>
  $fetch<{ id: string; text_html: string | null }[]>('/api/bs/indikatoren_texte'),
)

const textById = computed<Record<string, string>>(() =>
  Object.fromEntries((texte.value ?? []).map(t => [t.id, t.text_html ?? ''])),
)

const BASE = '/data/indikatoren'

const { data, error } = await useAsyncData('indikatoren', async () => {
  const meta = await $fetch<IndikatorenMeta>(`${BASE}/meta.json`)
  const indikatoren = buildIndikatoren(meta)
  const csvs = await Promise.all(
    indikatoren.map(i => $fetch<string>(`${BASE}/${i.file}`, { responseType: 'text' })),
  )
  return indikatoren.map((i, idx) => ({ ...i, csv: csvs[idx] as string }))
}, { server: false })

function onSwitch(to: ViewMode) {
  if (to === 'tag') router.push({ path: '/tagesansicht', query: { datum: selectedDate.value } })
  else if (to === 'woche') router.push({ path: '/wochenansicht', query: { datum: selectedDate.value } })
  else if (to === 'jahr') router.push({ path: '/jahresansicht', query: { datum: selectedDate.value } })
}

useHead({ title: 'Indikatoren – Veranstaltungen im Raum St. Jakob' })
</script>

<template>
  <AppHeader
      viewMode="indikatoren"
      v-model="selectedDate"
      @switchView="onSwitch"
  />

  <div class="container">
    <div class="mt-40 mb-50">
      <h2 class="section-title mb-20">Indikatoren</h2>
      <div class="lg:text-xl max-w-[900px]" v-html="textById['indikatoren.lead']" />
    </div>

    <p v-if="error || texteError" class="text-red-700 mb-50">
      Die Daten für die Indikatoren konnten nicht geladen werden.
    </p>

    <section
        v-for="ind in data ?? []"
        :id="ind.id"
        :key="ind.id"
        class="mb-70 lg:mb-100"
    >
      <h3 class="text-lg font-bold text-green-600 mb-15 max-w-[900px]">
        {{ ind.title }}
      </h3>
      <div class="grid gap-30 lg:grid-cols-3 lg:gap-50 items-start">
        <div class="lg:col-span-2 min-w-0">
          <Charts :data="ind.csv" :content="ind.config as any" />
        </div>
        <div>
          <div class="lg:text-lg" v-html="textById[ind.textId]" />
          <a
              class="button is-sm is-link mt-15"
              :href="ind.rawUrl"
              target="_blank"
              rel="noopener noreferrer"
          >
            Rohdaten anzeigen
            <span class="sr-only">Externer Link, wird in einem neuen Tab oder Fenster geöffnet</span>
          </a>
        </div>
      </div>
    </section>
  </div>

  <hr class="h-[4px] border-none bg-green-600" />
  <SiteFooter />
</template>
