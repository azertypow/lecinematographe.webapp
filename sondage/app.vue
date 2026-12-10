<script setup lang="ts">
const { html } = useInfosBorne()
const { abandonner } = useBrouillon()
const { avertissement, generation, occupe, prolonger, ecouter } = useInactivite()
const { surveiller } = useFileParticipations()

const infos = ref<HTMLDialogElement | null>(null)
const titreInfos = ref<HTMLElement | null>(null)
const delai = ref<HTMLDialogElement | null>(null)
const titreDelai = ref<HTMLElement | null>(null)
const ouvert = ref(false)

ecouter()
surveiller()

watch(avertissement, async (visible) => {
  if (visible === false) {
    return
  }

  await nextTick()
  delai.value?.showModal()
  titreDelai.value?.focus()
})

watch(generation, () => {
  ouvert.value = false
})

async function ouvrirInfos() {
  ouvert.value = true
  await nextTick()
  infos.value?.showModal()
  titreInfos.value?.focus()
}

function fermerInfos() {
  infos.value?.close()
  ouvert.value = false
}

function clicInfos(evenement: MouseEvent) {
  if (evenement.target === infos.value) {
    fermerInfos()
  }
}

function accueil(evenement: MouseEvent) {
  if (occupe.value > 0) {
    evenement.preventDefault()
    return
  }

  abandonner()
}
</script>

<template>
  <div class="borne">
    <a class="passer" href="#contenu">Aller au contenu</a>
    <header class="entete">
      <NuxtLink to="/" class="marque" aria-label="Le Cinématographe" @click="accueil">
        <img
          class="marque__oeil"
          src="/marque/leCinematographe-icon.svg"
          alt=""
          width="48"
          height="55"
        >
        <img
          class="marque__nom"
          src="/marque/leCinematographe-logo_type--white.svg"
          alt=""
        >
      </NuxtLink>
      <button type="button" class="info" aria-label="Informations" @click="ouvrirInfos">
        i
      </button>
    </header>
    <main id="contenu" class="contenu">
      <NuxtPage />
    </main>
    <dialog
      v-if="ouvert"
      ref="infos"
      class="infos"
      aria-labelledby="titre-infos-borne"
      @click="clicInfos"
      @cancel="ouvert = false"
    >
      <h2 id="titre-infos-borne" ref="titreInfos" class="infos__titre" tabindex="-1">Informations</h2>
      <TexteRiche v-if="html.trim()" :html="html" />
      <p v-else class="lecture">Aucune information pour le moment.</p>
      <button type="button" class="pilule" @click="fermerInfos">Fermer</button>
    </dialog>
    <dialog
      v-if="avertissement"
      ref="delai"
      class="infos"
      aria-labelledby="titre-delai"
      @cancel.prevent
    >
      <h2 id="titre-delai" ref="titreDelai" class="infos__titre" tabindex="-1">Vous êtes toujours là ?</h2>
      <p class="lecture">Sans nouvelle action, l’écran revient à l’accueil et les réponses affichées sont effacées.</p>
      <button type="button" class="pilule" @click="prolonger">Continuer</button>
    </dialog>
  </div>
</template>
