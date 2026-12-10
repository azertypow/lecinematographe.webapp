<script setup lang="ts">
const { data, error, pending, refresh } = await useCatalogue()
const { commencer, abandonner } = useBrouillon()
const { definir } = useInfosBorne()
const { generation, saisie, occuper, liberer } = useInactivite()

const email = ref('')
const message = ref('')
const erreurMail = ref('')
const envoi = ref(false)
const config = useRuntimeConfig()

const sondages = computed(() => data.value?.sondages ?? [])
const newsletter = computed(() => data.value?.newsletter)
const etiquette = computed(() => data.value?.configuration.etiquette?.trim() || 'Sondage')
const information = computed(() => data.value?.configuration.information?.trim() ?? '')

watch(information, (valeur) => {
  definir(valeur === '' ? '' : `<p>${echapper(valeur)}</p>`)
}, { immediate: true })

watch(email, valeur => {
  saisie.value = valeur.trim() !== ''
})

watch(generation, () => {
  email.value = ''
  message.value = ''
  erreurMail.value = ''
})

onMounted(() => {
  saisie.value = email.value.trim() !== ''
  abandonner()
  refresh()
  const minute = window.setInterval(() => {
    if (document.visibilityState === 'visible') {
      refresh()
    }
  }, 20000)
  onUnmounted(() => window.clearInterval(minute))
})

function echapper(texte: string) {
  return texte.replace(/[&<>"']/g, (signe) => {
    const signes: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }
    return signes[signe] ?? signe
  })
}

async function inscrire() {
  erreurMail.value = ''
  message.value = ''
  const adresse = email.value.trim()

  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adresse) === false || adresse.length > 254) {
    erreurMail.value = 'Cette adresse e-mail n’est pas valide.'
    return
  }

  envoi.value = true
  occuper()

  try {
    const reponse = await $fetch<{ message?: string }>(`${config.public.apiBase}/api/newsletter`, {
      method: 'POST',
      body: { email: adresse },
    })
    email.value = ''
    message.value = reponse.message?.trim() || 'Merci, votre inscription est enregistrée.'
  } catch (exception) {
    erreurMail.value = messageErreur(exception)
  } finally {
    envoi.value = false
    liberer()
  }
}

function messageErreur(exception: unknown) {
  if (exception && typeof exception === 'object' && 'data' in exception) {
    const corps = exception.data
    if (corps && typeof corps === 'object' && 'message' in corps && typeof corps.message === 'string') {
      return corps.message
    }
  }

  return 'L’inscription n’a pas abouti. Réessayez.'
}
</script>

<template>
  <div class="accueil">
    <p v-if="pending && sondages.length === 0" class="etat" role="status">Chargement des sondages.</p>

    <div v-else-if="sondages.length === 0 && (error || data?.status !== 'ok')" class="etat" role="alert">
      <p>La connexion est nécessaire pour afficher les sondages.</p>
      <button type="button" class="pilule" @click="refresh()">Réessayer</button>
    </div>

    <template v-else>
      <h1 class="sr">Sondages</h1>

      <article v-for="sondage in sondages" :key="sondage.id" class="bloc">
        <div class="etiquette">
          <span class="filet" />
          <p class="etiquette__mot">{{ etiquette }}</p>
          <span class="filet" />
        </div>
        <h2 class="bloc__titre">{{ sondage.titre }}</h2>
        <TexteRiche :html="sondage.description" />
        <NuxtLink
          :to="`/sondage/${sondage.id}`"
          class="pilule"
          :aria-label="`Répondre au sondage : ${sondage.titre}`"
          @click="commencer(sondage.id, false, false)"
        >
          Répondre au sondage
        </NuxtLink>
      </article>

      <section v-if="newsletter?.actif" class="bloc" aria-labelledby="titre-newsletter">
        <div class="etiquette">
          <span class="filet" />
          <h2 id="titre-newsletter" class="etiquette__mot">{{ newsletter.titre?.trim() || 'Newsletter' }}</h2>
          <span class="filet" />
        </div>
        <p v-if="newsletter.description?.trim()" class="chapeau">{{ newsletter.description }}</p>
        <form class="courriel" @submit.prevent="inscrire">
          <label class="sr" for="courriel">Adresse e-mail</label>
          <input
            id="courriel"
            v-model="email"
            type="email"
            name="email"
            inputmode="email"
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
            maxlength="254"
            placeholder="Votre email"
            required
            :aria-invalid="erreurMail ? true : undefined"
          >
          <button type="submit" :disabled="envoi">Envoyer</button>
        </form>
        <p v-if="erreurMail" class="erreur" role="alert">{{ erreurMail }}</p>
        <p v-if="message" class="chapeau" role="status">{{ message }}</p>
      </section>
    </template>
  </div>
</template>
