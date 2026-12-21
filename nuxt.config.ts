// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  devtools: { enabled: true },
  runtimeConfig: {
      public: {
          lecinematographeEngineToken: process.env.NUXT_PUBLIC_LECINEMATOGRAPHE_ENGINE_TOKEN || ''
      }
  },

  devServer: {
      port: 3001
  },

  vite: {
      server: {
          proxy: {
              "/__cms": {
                  target: "https://cms.lecinematographe.ch",
                  changeOrigin: true,
                  rewrite: (path) => path.replace(/^\/__cms/, "/api"),
              },
          },
      },
  },

  css: [
      '~/assets/style/_main.scss'
  ],

  app: {
      // baseURL: '/lecinematographe.webapp/',
      baseURL: '/',
      pageTransition: {
          name: 'page',
          mode: 'out-in',
      },
      head: {
          title: 'Le Cinématographe'
      },
  },

  ssr: false,
  compatibilityDate: '2025-03-27'
})
