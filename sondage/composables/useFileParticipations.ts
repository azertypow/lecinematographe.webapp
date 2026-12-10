import type { ValeurReponse } from './useBrouillon'

export interface ParticipationEnAttente {
  id: string
  sondageId: string
  reponses: { questionId: string, valeur: ValeurReponse }[]
  creeLe: number
}

const NOM = 'sondages-borne'
const MAGASIN = 'file'
const ECOUTES: Array<[string, EventListener]> = []

let apiBase = ''
let surveillance = false
let vidage: Promise<void> | null = null
let controle: number | undefined
let auRetour: EventListener | null = null

export function statutHttp(exception: unknown) {
  if (exception === null || typeof exception !== 'object') {
    return null
  }

  const candidat = exception as { statusCode?: unknown, status?: unknown }

  if (typeof candidat.statusCode === 'number') {
    return candidat.statusCode
  }

  if (typeof candidat.status === 'number') {
    return candidat.status
  }

  return null
}

export function estTransitoire(exception: unknown) {
  const statut = statutHttp(exception)

  if (statut === null || statut === 0) {
    return true
  }

  return statut === 408 || statut === 429 || statut >= 500
}

function ouvrir(): Promise<IDBDatabase> {
  return new Promise((resoudre, rejeter) => {
    const requete = indexedDB.open(NOM, 1)

    requete.onupgradeneeded = () => {
      const base = requete.result

      if (base.objectStoreNames.contains(MAGASIN) === false) {
        base.createObjectStore(MAGASIN, { keyPath: 'id' })
      }
    }

    requete.onsuccess = () => resoudre(requete.result)
    requete.onerror = () => rejeter(requete.error ?? new Error('IndexedDB indisponible'))
  })
}

function executer<T>(mode: IDBTransactionMode, action: (magasin: IDBObjectStore) => IDBRequest<T>) {
  return ouvrir().then(base => new Promise<T>((resoudre, rejeter) => {
    const transaction = base.transaction(MAGASIN, mode)
    const requete = action(transaction.objectStore(MAGASIN))

    requete.onsuccess = () => resoudre(requete.result)
    requete.onerror = () => rejeter(requete.error ?? new Error('Lecture de la file impossible'))
    transaction.oncomplete = () => base.close()
    transaction.onerror = () => {
      base.close()
      rejeter(transaction.error ?? new Error('Écriture de la file impossible'))
    }
  }))
}

export function useFileParticipations() {
  async function deposer(entree: ParticipationEnAttente) {
    const copie = JSON.parse(JSON.stringify(entree)) as ParticipationEnAttente
    await executer('readwrite', magasin => magasin.put(copie))
  }

  async function lister() {
    const liste = await executer<ParticipationEnAttente[]>('readonly', magasin => magasin.getAll())

    return liste.sort((une, autre) => une.creeLe - autre.creeLe)
  }

  async function retirer(id: string) {
    await executer('readwrite', magasin => magasin.delete(id))
  }

  async function envoyerTout() {
    if (apiBase === '' || navigator.onLine === false) {
      return
    }

    let liste: ParticipationEnAttente[]

    try {
      liste = await lister()
    } catch {
      return
    }

    for (const entree of liste) {
      try {
        await $fetch(`${apiBase}/api/sondages/${entree.sondageId}/participations`, {
          method: 'POST',
          timeout: 8000,
          body: {
            id: entree.id,
            reponses: entree.reponses,
          },
        })
        await retirer(entree.id)
      } catch (exception) {
        if (estTransitoire(exception)) {
          break
        }

        await retirer(entree.id)
      }
    }
  }

  function vider() {
    if (vidage !== null) {
      return vidage
    }

    vidage = envoyerTout().finally(() => {
      vidage = null
    })

    return vidage
  }

  function surveiller() {
    if (surveillance || import.meta.client === false) {
      return
    }

    surveillance = true
    apiBase = useRuntimeConfig().public.apiBase

    const lancer: EventListener = () => {
      void vider()
    }

    auRetour = () => {
      if (document.visibilityState === 'visible') {
        lancer()
      }
    }
    window.addEventListener('online', lancer)
    document.addEventListener('visibilitychange', auRetour)
    controle = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        lancer()
      }
    }, 20000)
    ECOUTES.push(['online', lancer])
    lancer()
  }

  return { deposer, lister, retirer, vider, surveiller }
}

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    for (const [nom, fonction] of ECOUTES) {
      window.removeEventListener(nom, fonction)
    }
    ECOUTES.length = 0
    if (auRetour !== null) {
      document.removeEventListener('visibilitychange', auRetour)
      auRetour = null
    }
    window.clearInterval(controle)
    surveillance = false
  })
}
