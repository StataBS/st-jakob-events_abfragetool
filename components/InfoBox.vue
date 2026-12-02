<script setup lang="ts">
const props = withDefaults(defineProps<{
  /** Array of HTML strings */
  htmlBlocks?: string[]
  title?: string
  iconMask?: string | null
}>(), {
  htmlBlocks: () => [],
  title: 'Information',
  iconMask: null,
})

const uniqueHtml = computed(() =>
    Array.from(new Set((props.htmlBlocks || [])
        .map(h => (h || '').trim())
        .filter(Boolean)))
)
</script>

<template>
  <Box
      v-if="uniqueHtml.length"
      variant="info"
      :title="title"
  >
    <template v-if="iconMask" #icon>
      <MaskIcon :src="iconMask" class="w-full h-full" />
    </template>
    <div class="space-y-4">
      <div v-for="(html, i) in uniqueHtml" :key="i" v-html="html" />
    </div>
  </Box>
</template>
