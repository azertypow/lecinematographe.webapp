export type ValeurReponse = string | number | string[]

export type EtapeSondage = 'intro' | 'fin' | number

export interface BrouillonSondage {
  sondageId: string
  etape: EtapeSondage
  participationId: string
  reponses: Record<string, ValeurReponse>
}

export function useBrouillon() {
  const brouillon = useState<BrouillonSondage | null>('sondage-brouillon', () => null)

  function commencer(sondageId: string, _avecIntroduction = false, reprendre = true) {
    if (reprendre && brouillon.value?.sondageId === sondageId) {
      return
    }

    brouillon.value = {
      sondageId,
      etape: 0,
      participationId: crypto.randomUUID(),
      reponses: {},
    }
  }

  function abandonner() {
    brouillon.value = null
  }

  function definir(questionId: string, valeur: ValeurReponse) {
    if (brouillon.value === null) {
      return
    }

    brouillon.value.reponses[questionId] = valeur
  }

  function aller(etape: EtapeSondage) {
    if (brouillon.value === null) {
      return
    }

    brouillon.value.etape = etape
  }

  return { brouillon, commencer, abandonner, definir, aller }
}
