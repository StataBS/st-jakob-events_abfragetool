// https://nuxt.com/docs/api/configuration/nuxt-config
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineNuxtConfig } from 'nuxt/config'
import designSystemPlugin from '@kanton-basel-stadt/designsystem/vite'

const __dirname = dirname(fileURLToPath(import.meta.url))
const localDataVisuals = [
  join(__dirname, '../data-visuals'),
  join(__dirname, '../nuxt/data-visuals'),
].find(dir => existsSync(join(dir, 'nuxt.config.ts')))
const dataVisualsLayer = localDataVisuals ?? [
  'github:osaeedi/data-visuals#main',
  {
    install: true,
    auth: process.env.LAYER_GITHUB_TOKEN,
  },
]

const allPlugins = designSystemPlugin({
  iconOptions: {
    compiler: 'vue3',
  },
})
const designSystemPlugins = (Array.isArray(allPlugins) ? allPlugins : [allPlugins])
  .filter((p: any) => p.name !== '@kanton-basel-stadt/designsystem/postcss-tailwind')
const env = (globalThis as any).process?.env ?? {}

const tailwindEntry = join(__dirname, 'assets/css/tailwind.css')
const dataVisualsTailwindReference = {
  name: 'data-visuals-tailwind-reference',
  enforce: 'pre' as const,
  transform(code: string, id: string) {
    if (!id.includes('type=style') || !code.includes('@apply') || code.includes('@reference')) return
    return { code: `@reference "${tailwindEntry}";\n${code}`, map: null }
  },
}

export default defineNuxtConfig({
  compatibilityDate: '2024-11-01',
  devtools: { enabled: true },

  extends: [
    'github:DCC-BS/nuxt-layers/feedback-control',
    dataVisualsLayer as any,
  ],

  modules: [
    'motion-v/nuxt',
    '@vite-pwa/nuxt',
    '@nuxt/scripts',
  ],

  vite: {
    plugins: [dataVisualsTailwindReference, ...designSystemPlugins] as any,
  },

  app: {
    baseURL: '/',
    head: {
      htmlAttrs: { lang: 'de' },
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1.0' },
        { name: 'theme-color', content: '#00838f' },
        {
          name: 'description',
          content: 'Überblick über aktuelle Veranstaltungen im Raum St. Jakob in Basel sowie Informationen zur Anreise und zur Verkehrssituation vor Ort.',
        },
      ],
      title: 'Veranstaltungen im Raum St. Jakob',
      link: [
        { rel: 'icon', type: 'image/x-icon', href: '/icons/favicon.png' },
      ],
    },
  },

  vue: {
    compilerOptions: {
      isCustomElement: tag => tag === 'map-bs',
    },
  },

  runtimeConfig: {
    bsApiKey: '',
    mapbsApiKey: '',
    feedback: {
      repo: "Feedback_st-jakob-events",
      repoOwner: "DCC-BS",
      project: "st-jakob-events_abfragetool",
      githubToken: env.GITHUB_TOKEN,
    },
    public: {
      matomoUrl: '',
      matomoSiteId: '',
    },
  },

  i18n: {
    defaultLocale: 'de',
  },

  css: [
    'v-calendar/style.css',
    '~/assets/css/tailwind.css'
  ],
})
