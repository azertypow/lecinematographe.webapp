<template>
    <form class="archives-search" :class="placement === 'rest' ? null : `is-${placement}`" role="search" @submit.prevent="emit('submit')">
        <button type="submit" aria-label="Afficher les résultats">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                <circle cx="10" cy="10" r="7"/>
                <path d="m15 15 7 7"/>
            </svg>
        </button>
        <input
            id="archives-search"
            :value="modelValue"
            type="search"
            autocomplete="off"
            placeholder="Titre, cinéaste, pays…"
            aria-label="Rechercher dans les archives"
            @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
        />
        <button
            v-if="modelValue"
            type="button"
            class="archives-search__clear"
            aria-label="Effacer la recherche"
            @click="emit('update:modelValue', '')"
        >Effacer</button>
    </form>
</template>

<script setup lang="ts">
defineProps<{
    modelValue: string
    placement: "rest" | "parallax" | "docked"
}>()

const emit = defineEmits<{
    "update:modelValue": [value: string]
    submit: []
}>()
</script>
