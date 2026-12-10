export default defineNuxtPlugin(() => {
  if (import.meta.dev || !('serviceWorker' in navigator)) {
    return
  }

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // L'installation peut échouer hors HTTPS. La borne reste utilisable en ligne.
    })
  })
})
