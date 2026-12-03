<script setup lang="ts">
const props = defineProps<{
  label: string
  options: { value: string; label: string }[]
  modelValue: string
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()

const model = computed({
  get: () => props.modelValue,
  set: (v: string) => emit('update:modelValue', v),
})
</script>

<template>
  <div class="w-[360px] max-w-full">
    <DropdownSelect v-model="model" :label="label" :options="options">
      <template #label>
        <MaskIcon src="/icons/funnel.svg" class="w-20 h-20 shrink-0" />
        {{ label }}
      </template>
    </DropdownSelect>
  </div>
</template>
