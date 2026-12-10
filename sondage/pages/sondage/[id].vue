<script setup lang="ts">
import type { QuestionSondage, SondageAccueil } from '~/composables/useCatalogue'
import type { ValeurReponse } from '~/composables/useBrouillon'
import { messageReponse, reponseVide } from '~/composables/validerReponse'
import { estTransitoire } from '~/composables/useFileParticipations'

const route = useRoute()
const config = useRuntimeConfig()
const { data, error, pending, refresh } = await useCatalogue()
const { brouillon, commencer, abandonner, definir, aller } = useBrouillon()
const { definir: definirInfos } = useInfosBorne()
const { deposer } = useFileParticipations()
const { occuper, liberer } = useInactivite()

const fige = ref<SondageAccueil | null>(null)
const titre = ref<HTMLElement | null>(null)
const alerte = ref<HTMLElement | null>(null)
const erreur = ref('')
const envoi = ref(false)
let retourAccueil: number | undefined

const sondage = computed(() =>
  data.value?.sondages.find(entree => entree.id === route.params.id) ?? null,
)
const affiche = computed(() => fige.value ?? sondage.value)
const questions = computed(() => affiche.value?.questions ?? [])
const etape = computed(() => brouillon.value?.etape ?? 0)
const indexQuestion = computed(() => (typeof etape.value === 'number' ? etape.value : -1))
const question = computed(() => questions.value[indexQuestion.value] ?? null)
const information = computed(() => affiche.value?.information?.trim() ?? '')
const etiquette = computed(() => data.value?.configuration.etiquette?.trim() || 'Sondage')
const derniere = computed(() => indexQuestion.value >= questions.value.length - 1)

watch(information, valeur => definirInfos(valeur), { immediate: true })
onUnmounted(() => {
  definirInfos('')
  window.clearTimeout(retourAccueil)
})

watch([pending, sondage], () => {
  if (pending.value || data.value?.status !== 'ok') {
    return
  }

  if (sondage.value === null) {
    if (fige.value === null) {
      abandonner()
    }
    return
  }

  if (fige.value?.id !== sondage.value.id) {
    fige.value = JSON.parse(JSON.stringify(sondage.value)) as SondageAccueil
  }

  commencer(sondage.value.id)
}, { immediate: true })

watch(etape, async () => {
  erreur.value = ''
  await nextTick()
  titre.value?.focus()
})

function valeur(questionId: string) {
  return brouillon.value?.reponses[questionId]
}

function consigne(entree: QuestionSondage) {
  const presence = entree.obligatoire ? 'Obligatoire' : 'Facultatif'

  if (entree.type === 'choix-multiple') {
    return `${presence}, plusieurs réponses possibles.`
  }

  if (entree.type === 'choix-unique' || entree.type === 'oui-non') {
    return `${presence}, une seule réponse.`
  }

  if (entree.type === 'echelle') {
    return `${presence}, note de 1 à 5.`
  }

  return `${presence}.`
}

function retenue(entree: QuestionSondage, id: string) {
  const actuelle = valeur(entree.id)

  if (entree.type === 'choix-multiple') {
    return Array.isArray(actuelle) && actuelle.includes(id)
  }

  return actuelle === id
}

function choisirUnique(entree: QuestionSondage, id: string) {
  definir(entree.id, id)
  erreur.value = ''
}

function choisirMultiple(entree: QuestionSondage, id: string) {
  const actuelle = valeur(entree.id)
  const ids = Array.isArray(actuelle) ? actuelle : []
  const suivante = entree.options
    ?.map(option => option.id)
    .filter(optionId => optionId === id ? ids.includes(optionId) === false : ids.includes(optionId))
    ?? []

  definir(entree.id, suivante)
  erreur.value = ''
}

function ecrire(entree: QuestionSondage, evenement: Event) {
  const cible = evenement.target

  if (cible instanceof HTMLInputElement || cible instanceof HTMLTextAreaElement) {
    definir(entree.id, cible.value)
    erreur.value = ''
  }
}

function noter(note: number) {
  if (question.value === null) {
    return
  }

  definir(question.value.id, note)
  erreur.value = ''
}

function preparer(entree: QuestionSondage, actuelle: ValeurReponse | undefined) {
  if (typeof actuelle !== 'string') {
    return actuelle
  }

  const nette = actuelle.trim()

  if (nette === '') {
    return actuelle
  }

  definir(entree.id, nette)
  return nette
}

function peutReculer() {
  return indexQuestion.value > 0
}

function peutAvancer() {
  const actuelle = question.value

  if (actuelle === null || envoi.value) {
    return false
  }

  return messageReponse(actuelle, valeur(actuelle.id)) === null
}

function precedent() {
  if (indexQuestion.value > 0) {
    aller(indexQuestion.value - 1)
  }
}

async function suivant() {
  const actuelle = question.value

  if (actuelle === null || peutAvancer() === false) {
    return
  }

  if (derniere.value) {
    await envoyer()
    return
  }

  aller(indexQuestion.value + 1)
}

async function envoyer() {
  const page = affiche.value

  if (page === null || brouillon.value === null) {
    return
  }

  const reponses = questions.value.flatMap((entree) => {
    const nette = preparer(entree, valeur(entree.id))

    if (reponseVide(nette)) {
      return []
    }

    return [{ questionId: entree.id, valeur: nette }]
  })

  envoi.value = true
  erreur.value = ''
  occuper()

  const participation = {
    id: brouillon.value.participationId,
    sondageId: page.id,
    reponses,
    creeLe: Date.now(),
  }

  try {
    await $fetch(`${config.public.apiBase}/api/sondages/${page.id}/participations`, {
      method: 'POST',
      timeout: 8000,
      body: {
        id: participation.id,
        reponses: participation.reponses,
      },
    })
    aller('fin')
    rentrer()
  } catch (exception) {
    if (estTransitoire(exception) === false) {
      erreur.value = messageErreur(exception)
      return
    }

    try {
      await deposer(participation)
    } catch {
      erreur.value = 'Les réponses n’ont pas pu être conservées. Réessayez.'
      return
    }

    aller('attente')
    rentrer()
  } finally {
    envoi.value = false
    liberer()
  }
}

function rentrer() {
  retourAccueil = window.setTimeout(() => {
    abandonner()
    navigateTo('/')
  }, 5000)
}

function messageErreur(exception: unknown) {
  if (exception && typeof exception === 'object' && 'data' in exception) {
    const corps = exception.data
    if (corps && typeof corps === 'object' && 'message' in corps && typeof corps.message === 'string') {
      return corps.message
    }
  }

  return 'Les réponses n’ont pas pu être enregistrées.'
}

function toucheChamp(evenement: KeyboardEvent) {
  if (evenement.key === 'Enter' && peutAvancer()) {
    evenement.preventDefault()
    suivant()
  }
}
</script>

<template>
  <div class="parcours">
    <div class="parcours__corps">
      <p v-if="pending && affiche === null" class="etat" role="status">Chargement du sondage.</p>

      <div v-else-if="(error || data?.status !== 'ok') && affiche === null" class="etat" role="alert">
        <p>La connexion est nécessaire pour afficher le sondage.</p>
        <button type="button" class="pilule" @click="refresh()">Réessayer</button>
      </div>

      <div v-else-if="affiche === null" class="etat" role="alert">
        <p>Ce sondage n’est plus disponible.</p>
      </div>

      <div v-else-if="etape === 'attente'" class="scene">
        <div class="etiquette">
          <span class="filet" />
          <p class="etiquette__mot">{{ etiquette }} : {{ affiche.titre }}</p>
          <span class="filet" />
        </div>
        <h1 ref="titre" class="question__intitule" tabindex="-1">Réponses conservées</h1>
        <p class="chapeau" role="status">Elles restent sur cette borne et partiront au retour de la connexion.</p>
      </div>

      <div v-else-if="etape === 'fin'" class="scene">
        <div class="etiquette">
          <span class="filet" />
          <p class="etiquette__mot">{{ etiquette }} : {{ affiche.titre }}</p>
          <span class="filet" />
        </div>
        <h1 ref="titre" class="question__intitule" tabindex="-1">{{ affiche.confirmation }}</h1>
        <p class="chapeau" role="status">Retour à l’accueil dans un instant.</p>
      </div>

      <div v-else-if="question" class="scene">
        <div class="etiquette">
          <span class="filet" />
          <p class="etiquette__mot">{{ etiquette }} : {{ affiche.titre }}</p>
          <span class="filet" />
        </div>
        <p ref="titre" class="progression" tabindex="-1">
          {{ indexQuestion + 1 }}/{{ questions.length }}
        </p>
        <h1 :id="`question-${question.id}`" class="question__intitule">
          {{ question.intitule }}
        </h1>
        <p class="sr">{{ consigne(question) }}</p>

        <div class="zone">
          <div
            v-if="question.type === 'choix-unique' || question.type === 'choix-multiple'"
            class="reponses"
            :role="question.type === 'choix-unique' ? 'radiogroup' : 'group'"
            :aria-labelledby="`question-${question.id}`"
          >
            <button
              v-for="option in question.options"
              :key="option.id"
              type="button"
              class="choix"
              :class="{ 'choix--retenu': retenue(question, option.id) }"
              :role="question.type === 'choix-unique' ? 'radio' : 'checkbox'"
              :aria-checked="retenue(question, option.id)"
              @click="question.type === 'choix-unique' ? choisirUnique(question, option.id) : choisirMultiple(question, option.id)"
            >
              <span class="coche" :class="{ 'coche--oui': retenue(question, option.id) }" aria-hidden="true" />
              {{ option.libelle }}
            </button>
          </div>

          <div
            v-else-if="question.type === 'oui-non'"
            class="reponses"
            role="radiogroup"
            :aria-labelledby="`question-${question.id}`"
          >
            <button
              v-for="option in [{ id: 'oui', libelle: 'Oui' }, { id: 'non', libelle: 'Non' }]"
              :key="option.id"
              type="button"
              class="choix"
              :class="{ 'choix--retenu': valeur(question.id) === option.id }"
              role="radio"
              :aria-checked="valeur(question.id) === option.id"
              @click="choisirUnique(question, option.id)"
            >
              <span class="coche" :class="{ 'coche--oui': valeur(question.id) === option.id }" aria-hidden="true" />
              {{ option.libelle }}
            </button>
          </div>

          <div v-else-if="question.type === 'echelle'" class="echelle" role="radiogroup" :aria-labelledby="`question-${question.id}`">
            <button
              v-for="note in 5"
              :key="note"
              type="button"
              class="choix"
              :class="{ 'choix--retenu': valeur(question.id) === note }"
              role="radio"
              :aria-checked="valeur(question.id) === note"
              :aria-label="`Note ${note} sur 5`"
              @click="noter(note)"
            >
              {{ note }}
            </button>
          </div>

          <template v-else>
            <textarea
              v-if="question.type === 'texte-long'"
              class="champ champ--long"
              :value="typeof valeur(question.id) === 'string' ? valeur(question.id) : ''"
              :maxlength="4000"
              :aria-labelledby="`question-${question.id}`"
              :aria-required="question.obligatoire"
              :aria-invalid="erreur ? true : undefined"
              rows="4"
              @input="ecrire(question, $event)"
            />
            <input
              v-else
              class="champ"
              :type="question.type === 'email' ? 'email' : 'text'"
              :inputmode="question.type === 'email' ? 'email' : 'text'"
              :value="typeof valeur(question.id) === 'string' ? valeur(question.id) : ''"
              :maxlength="question.type === 'email' ? 254 : 200"
              autocomplete="off"
              :autocapitalize="question.type === 'email' ? 'off' : 'sentences'"
              :spellcheck="question.type === 'email' ? false : true"
              enterkeyhint="next"
              :aria-labelledby="`question-${question.id}`"
              :aria-required="question.obligatoire"
              :aria-invalid="erreur ? true : undefined"
              @input="ecrire(question, $event)"
              @keydown="toucheChamp"
            >
          </template>

          <p v-if="erreur" ref="alerte" class="erreur" role="alert" tabindex="-1">{{ erreur }}</p>

          <div class="nav-questions">
            <button
              type="button"
              class="pilule"
              :disabled="peutReculer() === false"
              aria-label="Question précédente"
              @click="precedent"
            >
              Précédent
            </button>
            <button
              type="button"
              class="pilule"
              :disabled="peutAvancer() === false"
              :aria-label="derniere ? 'Envoyer les réponses' : 'Question suivante'"
              @click="suivant"
            >
              {{ derniere ? 'Envoyer' : 'Suivant' }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <div class="parcours__bas">
      <NuxtLink v-if="envoi === false" to="/" class="retour">Retour à l'accueil</NuxtLink>
      <button v-else type="button" class="retour" disabled>Retour à l'accueil</button>
    </div>
  </div>
</template>
