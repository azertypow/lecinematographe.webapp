<template>
    <form ref="form" class="archives-search" :class="placement === 'rest' ? null : `is-${placement}`" role="search" @submit.prevent="emit('submit')">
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
const props = defineProps<{
    modelValue: string
    placement: "rest" | "parallax" | "docked"
}>()

const emit = defineEmits<{
    "update:modelValue": [value: string]
    submit: []
}>()

const form = ref<HTMLFormElement | null>(null)
let heightFrame = 0

function searchHeight(placement: typeof props.placement) {
    const narrow = window.innerWidth <= 700
    if (placement === "rest") {
        if (narrow) return 54
        return Math.min(72, Math.max(46, window.innerWidth * 0.054))
    }
    return narrow ? 48 : 46
}

watch(() => props.placement, (next, previous) => {
    const element = form.value
    if (!element || !previous || next === previous) return
    const from = parseFloat(element.style.height) || element.getBoundingClientRect().height
    const to = searchHeight(next)
    cancelAnimationFrame(heightFrame)
    if (Math.abs(from - to) < 1 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        element.style.height = ""
        return
    }
    const start = performance.now()
    const step = (now: number) => {
        const progress = Math.min(1, (now - start) / 600)
        const eased = progress < 0.5
            ? 2 * progress * progress
            : 1 - ((-2 * progress + 2) ** 2) / 2
        element.style.height = `${from + (to - from) * eased}px`
        if (progress < 1) heightFrame = requestAnimationFrame(step)
        else element.style.height = ""
    }
    heightFrame = requestAnimationFrame(step)
})
</script>
