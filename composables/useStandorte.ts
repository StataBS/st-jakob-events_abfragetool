export type StandortInfo = { bounds: string }

export function useStandorte() {
  return useAsyncData<Record<string, StandortInfo>>(
    'standorte',
    () => $fetch('/api/standorte'),
    { server: false, default: () => ({}) },
  )
}
