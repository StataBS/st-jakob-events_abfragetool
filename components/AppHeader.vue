<script setup lang="ts">
import IconArrowNorthEast from '@kanton-basel-stadt/designsystem/icons/symbol/arrow-north-east'
import IconCaret from '@kanton-basel-stadt/designsystem/icons/symbol/caret'
import { parseISO } from '~/composables/useDateUtils'

export type ViewMode = 'tag' | 'woche' | 'jahr' | 'indikatoren'

const props = defineProps<{
  viewMode: ViewMode
  modelValue: string
  eventCounts?: Record<string, number>
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', v: string): void
  (e: 'switchView', to: ViewMode): void
  (e: 'shift', delta: number): void
}>()

const link =
    'https://www.bs.ch/jsd/polizei/fuer-ihre-sicherheit/im-verkehr/im-strassenverkehr/bikantonale-geschaeftsstelle-eventverkehr-st-jakob'

const selectedDate = computed({
  get: () => props.modelValue,
  set: (v: string) => emit('update:modelValue', v),
})

const selectedYear = computed(() => {
  const d = parseISO(props.modelValue)
  return d ? d.getFullYear() : new Date().getFullYear()
})

const switchTargets = computed<{ to: ViewMode; label: string }[]>(() => {
  const all: { to: ViewMode; label: string }[] = [
    { to: 'tag', label: 'Tagesansicht' },
    { to: 'woche', label: 'Wochenansicht' },
    { to: 'jahr', label: 'Jahresansicht' },
    { to: 'indikatoren', label: 'Indikatoren' },
  ]
  return all.filter(t => t.to !== props.viewMode)
})

function switchTo(to: ViewMode) {
  if (to === 'indikatoren') navigateTo('/indikatoren')
  else emit('switchView', to)
}

const MIN_YEAR = 2025

const prevAria = computed(() => {
  if (props.viewMode === 'jahr') return 'Vorheriges Jahr'
  if (props.viewMode === 'woche') return 'Vorherige Woche'
  return 'Vorheriger Tag'
})

const nextAria = computed(() => {
  if (props.viewMode === 'jahr') return 'Nächstes Jahr'
  if (props.viewMode === 'woche') return 'Nächste Woche'
  return 'Nächster Tag'
})

const canGoPrev = computed(() => {
  if (props.viewMode !== 'jahr') return true
  return selectedYear.value > MIN_YEAR
})

const isFilterVisible = ref(true)
let lastScrollY = 0
let ticking = false
let anchorJumping = false
let anchorJumpTimer: ReturnType<typeof setTimeout> | undefined

function extendAnchorJump(ms: number) {
  clearTimeout(anchorJumpTimer)
  anchorJumpTimer = setTimeout(() => { anchorJumping = false }, ms)
}

function onScroll() {
  if (anchorJumping) extendAnchorJump(200)
  if (ticking) return
  ticking = true
  window.requestAnimationFrame(() => {
    const currentScrollY = window.scrollY
    if (anchorJumping) isFilterVisible.value = currentScrollY <= 0
    else if (currentScrollY <= 0) isFilterVisible.value = true
    else if (currentScrollY > lastScrollY && currentScrollY > 300) isFilterVisible.value = false
    else if (currentScrollY < lastScrollY) isFilterVisible.value = true
    lastScrollY = currentScrollY
    ticking = false
  })
}

function onAnchorClick(event: MouseEvent) {
  const link = (event.target as Element | null)?.closest?.('a[href*="#"]') as HTMLAnchorElement | null
  if (!link?.hash || link.pathname !== window.location.pathname) return
  anchorJumping = true
  extendAnchorJump(1500)
  isFilterVisible.value = false
}

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
  document.addEventListener('click', onAnchorClick, { capture: true })
})

onUnmounted(() => {
  window.removeEventListener('scroll', onScroll)
  document.removeEventListener('click', onAnchorClick, { capture: true })
  clearTimeout(anchorJumpTimer)
})

const shiftBy = (direction: -1 | 1) => {
  if (direction === -1 && !canGoPrev.value) return
  if (props.viewMode === 'jahr') emit('shift', direction)
  else if (props.viewMode === 'woche') emit('shift', direction * 7)
  else emit('shift', direction)
}
</script>

<template>
  <div class="border-b border-gray-400 bg-white">
    <div class="page-header">
      <div class="flex flex-col items-start gap-10 min-w-0 md:flex-row md:items-center md:flex-nowrap md:gap-30 lg:gap-60">
        <BSLogo href="/" :target-blank="false" aria-label="Logo - Kanton Basel-Stadt, zur Startseite" />
        <a href="/" aria-label="Logo - Kanton Basel-Landschaft, zur Startseite" class="flex items-baseline shrink-0">
          <img
              src="/icons/BL-logo.svg"
              alt="BL Logo"
              class="shrink-0 select-none h-[25px] lg:h-[32px] w-auto relative -top-[1px]"
          />
        </a>
      </div>
      <a :href="link" target="_blank" rel="noopener" class="button is-sm is-link ml-auto shrink-0">
        Über uns
      </a>
    </div>
  </div>

  <header>
    <section class="bg-white pt-30 lg:pt-50">
      <div class="container">
        <h1 class="text-2xl md:text-5xl font-bold text-green-600 mb-30 lg:mb-40">
          Veranstaltungen im <span class="whitespace-nowrap">Raum St. Jakob</span>
        </h1>
      </div>
    </section>
  </header>

  <section
      class="sticky-filter bg-green-100 border-t-2 border-green-600"
      :class="{ 'sticky-filter--hidden': !isFilterVisible }"
  >
      <div class="container py-30 lg:pb-50">
        <div>
          <div class="flex flex-wrap items-center gap-20">
            <div v-if="viewMode !== 'indikatoren'" class="flex items-center gap-5 shrink-0">
              <button
                  type="button"
                  class="button is-action is-icon-only shrink-0"
                  :class="{ 'opacity-40 cursor-not-allowed': !canGoPrev }"
                  :disabled="!canGoPrev"
                  @click="shiftBy(-1)"
                  :aria-label="prevAria"
                  :title="prevAria"
              >
                <span class="arrow-icon" style="transform: rotate(90deg);">
                  <component :is="IconCaret" data-symbol="caret" />
                </span>
              </button>

              <div v-if="viewMode === 'jahr'" class="w-[260px] max-w-full">
                <div
                    class="flex items-center justify-center h-[44px] px-15 bg-white border border-blue-900 rounded text-base text-gray-900"
                    aria-live="polite"
                >
                  {{ selectedYear }}
                </div>
              </div>
              <div v-else class="w-[260px] max-w-full">
                <DatePicker
                    v-model="selectedDate"
                    :event-counts="props.eventCounts"
                    class="w-full"
                />
              </div>

              <button
                  type="button"
                  class="button is-action is-icon-only shrink-0"
                  @click="shiftBy(1)"
                  :aria-label="nextAria"
                  :title="nextAria"
              >
                <span class="arrow-icon" style="transform: rotate(-90deg);">
                  <component :is="IconCaret" data-symbol="caret" />
                </span>
              </button>
            </div>

            <div class="flex flex-wrap items-center gap-10">
              <button
                  v-for="t in switchTargets"
                  :key="t.to"
                  type="button"
                  class="button is-action has-icon shrink-0 !px-10"
                  @click="switchTo(t.to)"
              >
                {{ t.label }}
                <span class="arrow-icon">
                  <component :is="IconArrowNorthEast" data-symbol="arrow-north-east" />
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
  </section>
</template>
