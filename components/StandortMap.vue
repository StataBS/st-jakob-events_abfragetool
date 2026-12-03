<script setup lang="ts">
const props = defineProps<{
  name: string
  bounds: string
}>()

const ready = ref(false)
const mapEl = ref<HTMLElement | null>(null)

let lockTimer: ReturnType<typeof setTimeout> | undefined

function lockMap(attempt = 0) {
  const shadow = mapEl.value?.shadowRoot ?? null
  if (shadow && !shadow.querySelector('#standort-map-lock')) {
    const style = document.createElement('style')
    style.id = 'standort-map-lock'
    style.textContent = [
      '.ol-zoom, .ol-zoom-in, .ol-zoom-out, .ol-control, .ol-attribution, .mapbs-zoom, [class*="zoom"] { display: none !important; }',
      'canvas, .ol-viewport { cursor: default !important; }',
    ].join(' ')
    shadow.appendChild(style)
  }
  if (attempt < 60) lockTimer = setTimeout(() => lockMap(attempt + 1), 50)
}

onBeforeUnmount(() => clearTimeout(lockTimer))

const polygonLayer = computed(() => {
  const url = `${window.location.origin}/api/mapbs/standort?name=${encodeURIComponent(props.name)}`
  return `${url}|${props.name}|rgb(20,108,139)|rgba(20,108,139,0.3)`
})

onMounted(async () => {
  try {
    await loadMapBsSdk()
    ready.value = true
    await nextTick()
    lockMap()
  } catch (error) {
    console.error('[mapbs] SDK could not be loaded', error)
  }
})
</script>

<template>
  <div class="standort-map mt-10">
    <map-bs
        v-if="ready"
        ref="mapEl"
        class="standort-map__canvas"
        background="grau"
        :webgllayers="polygonLayer"
        overlay="false"
        legend="false"
        search="false"
        centertoobject="BBOX"
        :centerto="bounds"
        embed="true"
    />
  </div>
</template>

<style scoped>
.standort-map {
  aspect-ratio: 343 / 200;
  overflow: hidden;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  background: #f3f4f6;
}

.standort-map__canvas {
  display: block;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
