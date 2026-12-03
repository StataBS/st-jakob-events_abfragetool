<script setup lang="ts">
const props = defineProps<{
  name: string
}>()

const { data: standorte } = useStandorte()
const info = computed(() => standorte.value?.[props.name.trim()])
</script>

<template>
  <IconHoverBox
      v-if="info"
      variant="map"
      :title="name"
      :aria-label="`Karte ${name}`"
  >
    <template #content>
      <StandortMap :name="name" :bounds="info.bounds" />
    </template>
  </IconHoverBox>
</template>
