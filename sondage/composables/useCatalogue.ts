export type TypeQuestion =
  | 'choix-unique'
  | 'choix-multiple'
  | 'texte-court'
  | 'texte-long'
  | 'echelle'
  | 'oui-non'
  | 'email'

export interface OptionQuestion {
  id: string
  libelle: string
}

export interface QuestionSondage {
  id: string
  intitule: string
  explication: string
  type: TypeQuestion
  obligatoire: boolean
  options?: OptionQuestion[]
}

export interface SondageAccueil {
  id: string
  titre: string
  description: string
  introduction: string
  information: string
  confirmation: string
  questions: QuestionSondage[]
}

export interface CatalogueSondages {
  status: string
  message?: string
  configuration: {
    etiquette: string
    information: string
  }
  newsletter: {
    actif: boolean
    titre: string
    description: string
  }
  sondages: SondageAccueil[]
}

export function useCatalogue() {
  const config = useRuntimeConfig()

  return useFetch<CatalogueSondages>(`${config.public.apiBase}/api/sondages`, {
    key: 'catalogue-sondages',
    getCachedData: (cle, nuxtApp, contexte) => {
      if (contexte.cause === 'refresh:manual' || contexte.cause === 'refresh:hook') {
        return undefined
      }

      return nuxtApp.payload.data[cle] ?? nuxtApp.static.data[cle]
    },
  })
}
