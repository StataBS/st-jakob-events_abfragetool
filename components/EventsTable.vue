<!-- EventsTable.vue -->
<script setup lang="ts">
import { computed } from 'vue'

type Item = Record<string, unknown>
const props = withDefaults(defineProps<{
  items?: Item[]
}>(), {
  items: () => [],
})

type Column = { key: string; label: string; always?: boolean; hidden?: boolean }

const columns: Column[] = [
  { key: 'name',      label: 'Name', always: true },
  { key: 'beginn',    label: 'Beginn' },
  { key: 'ende',      label: 'Ende' },
  { key: 'standort',  label: 'Standort' },
  { key: 'bemerkung', label: 'Bemerkung' },
]

const TICKET_BODY = 'Das ÖV-Ticket für die Hin- und Rückreise innerhalb des TNW-Gebiets ist im Veranstaltungspreis inkludiert.'

const isBlank = (v: unknown) =>
    v == null || (typeof v === 'string' && v.trim() === '')

const enhancedColumns = computed(() =>
    columns.map(col => {
      const allBlank = props.items.every(row => isBlank((row as Item)[col.key]))
      return {
        ...col,
        hidden: !col.always && allBlank,   // keep column but mark it “hidden”
      }
    })
)
</script>

<template>
  <Table :columns="enhancedColumns" :rows="items">
    <!-- Custom render for the Name column -->
    <template #cell-name="{ row, value }">
      <span class="inline-flex items-center gap-8">
        <a
            v-if="row.link"
            :href="row.link as string"
            target="_blank"
            rel="noopener"
        >
          {{ value }}
        </a>
        <template v-else>
          {{ value ?? '–' }}
        </template>

        <!-- Tickets icon if Ticketintegration is truthy -->
        <IconHoverBox
            v-if="row.ticketintegration"
            variant="info"
            title="Ticketintegration"
            :body="TICKET_BODY"
            aria-label="Ticketintegration"
        >
          <MaskIcon
              src="/icons/tickets.svg"
              class="w-20 h-20 text-primary-600"
          />
        </IconHoverBox>

        <a
            v-if="row.ics_link"
            :href="row.ics_link as string"
            download
            class="inline-flex text-primary-600 hover:text-primary-800"
            :title="`${value ?? 'Event'} zum Kalender hinzufügen`"
            :aria-label="`${value ?? 'Event'} zum Kalender hinzufügen`"
        >
          <MaskIcon src="/icons/calendar-plus.svg" class="w-20 h-20" />
        </a>
      </span>
    </template>

    <template #cell-standort="{ value }">
      <span v-if="value" class="inline-flex items-center gap-5">
        {{ value }}
        <StandortMapHover :name="String(value)" />
      </span>
      <template v-else>–</template>
    </template>
  </Table>
</template>
