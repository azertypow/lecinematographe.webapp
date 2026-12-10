import type { BrouillonSondage } from './useBrouillon'

const DELAI = 90_000
const AVANT = 15_000
const ECOUTES: Array<[string, EventListener]> = []

let avertissementTimer: number | undefined
let finTimer: number | undefined
let ecoute = false

export function useInactivite() {
  const brouillon = useState<BrouillonSondage | null>('sondage-brouillon', () => null)
  const avertissement = useState('inactivite-avertissement', () => false)
  const generation = useState('inactivite-generation', () => 0)
  const occupe = useState('inactivite-occupe', () => 0)
  const saisie = useState('inactivite-saisie', () => false)

  function geler() {
    window.clearTimeout(avertissementTimer)
    window.clearTimeout(finTimer)
    avertissementTimer = undefined
    finTimer = undefined
  }

  function protege() {
    return brouillon.value !== null || saisie.value === true
  }

  function armer() {
    if (import.meta.client === false) {
      return
    }

    geler()

    if (occupe.value > 0 || protege() === false) {
      avertissement.value = false
      return
    }

    avertissementTimer = window.setTimeout(() => {
      avertissement.value = true
    }, DELAI - AVANT)
    finTimer = window.setTimeout(() => {
      reinitialiser()
    }, DELAI)
  }

  function prolonger() {
    avertissement.value = false
    armer()
  }

  function activite() {
    if (occupe.value > 0 || protege() === false) {
      return
    }

    prolonger()
  }

  function reinitialiser() {
    if (occupe.value > 0) {
      return
    }

    avertissement.value = false
    saisie.value = false
    brouillon.value = null
    generation.value += 1
    geler()
    navigateTo('/')
  }

  function occuper() {
    occupe.value += 1
    avertissement.value = false
    geler()
  }

  function liberer() {
    occupe.value = Math.max(0, occupe.value - 1)

    if (occupe.value === 0) {
      armer()
    }
  }

  function ecouter() {
    if (ecoute || import.meta.client === false) {
      return
    }

    ecoute = true

    const reagir: EventListener = () => {
      activite()
    }

    for (const nom of ['pointerdown', 'keydown', 'input'] as const) {
      window.addEventListener(nom, reagir, true)
      ECOUTES.push([nom, reagir])
    }

    watch([() => brouillon.value !== null, saisie], () => {
      if (occupe.value > 0) {
        return
      }

      armer()
    })
  }

  return { avertissement, generation, occupe, saisie, prolonger, occuper, liberer, ecouter }
}

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    for (const [nom, fonction] of ECOUTES) {
      window.removeEventListener(nom, fonction, true)
    }
    ECOUTES.length = 0
    ecoute = false
    window.clearTimeout(avertissementTimer)
    window.clearTimeout(finTimer)
  })
}
