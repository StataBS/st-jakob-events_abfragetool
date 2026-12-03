// https://nuxt.com/docs/api/configuration/nuxt-config
import { defineNuxtConfig } from 'nuxt/config'
import designSystemPlugin from '@kanton-basel-stadt/designsystem/vite'

const allPlugins = designSystemPlugin({
  iconOptions: {
    compiler: 'vue3',
  },
})
const designSystemPlugins = (Array.isArray(allPlugins) ? allPlugins : [allPlugins])
  .filter((p: any) => p.name !== '@kanton-basel-stadt/designsystem/postcss-tailwind')
const env = (globalThis as any).process?.env ?? {}

export default defineNuxtConfig({
  compatibilityDate: '2024-11-01',
  devtools: { enabled: true },

  extends: [
    'github:DCC-BS/nuxt-layers/feedback-control',
  ],

  modules: [
    'motion-v/nuxt',
    '@vite-pwa/nuxt',
    '@nuxt/scripts',
  ],

  vite: {
    plugins: designSystemPlugins as any,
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
