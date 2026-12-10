<template>
    <nuxt-link class="archives-card" :to="`/film/${view.reference.id}`" :aria-label="view.film.title">
        <img
            v-if="display.thumbnail && posterSrc"
            :src="posterSrc"
            :alt="display.title ? '' : view.film.title"
            loading="lazy"
            decoding="async"
            @error="useOriginal = true"
        />
        <span v-else-if="display.thumbnail" class="archives-letterposter">{{ view.film.title }}</span>
        <strong v-if="display.title">{{ view.film.title }}</strong>
        <small v-if="display.director">{{ directors }}</small>
        <small v-if="display.year">{{ view.film.year ?? "—" }}</small>
        <small v-if="display.country">{{ countries }}</small>
        <small v-if="display.duration">{{ view.film.duration ? `${view.film.duration} min` : "—" }}</small>
        <small v-if="display.language">{{ languages }}</small>
        <small v-if="display.sessionType">{{ sessionType }}</small>
        <small v-if="display.date">{{ formatArchiveDate(view.reference.startAt) }}</small>
    </nuxt-link>
</template>

<script setup lang="ts">
import {formatArchiveDate, type ArchiveFilmView} from "~/_utils/archiveCatalog"
import {getCountryName} from "~/_utils/getCountryName"
import {proxyUrl} from "~/_utils/proxyUrl"
import type {ArchiveDisplayKey} from "~/composables/useArchivePreferences"

const props = defineProps<{
    view: ArchiveFilmView
    display: Record<ArchiveDisplayKey, boolean>
}>()

const useOriginal = ref(false)

const posterSrc = computed(() => {
    const url = props.view.film.posterUrl
    if (!url) return ""
    if (useOriginal.value) return url
    return proxyUrl(url, 480, 680)
})

const directors = computed(() => props.view.film.directors.join(", ") || "—")
const countries = computed(() => props.view.film.countries.map(code => getCountryName(code).value).join(", ") || "—")
const languages = computed(() => props.view.film.originalLanguages.join(", ") || "—")
const sessionType = computed(() => props.view.reference.sessionTypes.join(", ") || "—")
</script>
