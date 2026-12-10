const CACHE = "borne-2"
const PRECACHE = [
  "/",
  "/manifest.webmanifest",
  "/marque/icone-192.png",
  "/marque/icone-512.png",
  "/marque/apple-touch-icon.png",
  "/marque/leCinematographe-icon.svg",
  "/marque/leCinematographe-logo_type--white.svg",
  "/fonts/DINdong.woff2",
  "/fonts/DINdong.woff",
  "/fonts/InterVariable.ttf",
  "/fonts/InterVariable-Italic.ttf"
]

self.addEventListener("install", (evenement) => {
  evenement.waitUntil((async () => {
    const cache = await caches.open(CACHE)

    await Promise.all(PRECACHE.map(async (adresse) => {
      try {
        await cache.add(adresse)
      } catch (exception) {
        // Un fichier manquant ne doit pas empêcher l'installation.
      }
    }))

    await self.skipWaiting()
  })())
})

self.addEventListener("activate", (evenement) => {
  evenement.waitUntil((async () => {
    const cles = await caches.keys()
    await Promise.all(cles.filter((cle) => cle !== CACHE).map((cle) => caches.delete(cle)))
    await self.clients.claim()
  })())
})

self.addEventListener("fetch", (evenement) => {
  const requete = evenement.request

  if (requete.method !== "GET") {
    return
  }

  const url = new URL(requete.url)
  const catalogue = url.pathname === "/api/sondages"
  const memeOrigine = url.origin === self.location.origin

  if (memeOrigine === false && catalogue === false) {
    return
  }

  if (memeOrigine === true && url.pathname.startsWith("/api/")) {
    return
  }

  evenement.respondWith(reseauPuisCache(requete, requete.mode === "navigate" ? "/" : null))
})

async function reseauPuisCache(requete, secours) {
  const cache = await caches.open(CACHE)

  try {
    const reponse = await fetch(requete)

    if (reponse.ok) {
      await cache.put(requete, reponse.clone())
    }

    return reponse
  } catch (exception) {
    const garde = await cache.match(requete) || (secours ? await cache.match(secours) : null)

    if (garde) {
      return garde
    }

    throw exception
  }
}
