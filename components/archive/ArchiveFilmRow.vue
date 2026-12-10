<template>
    <tr>
        <td v-if="display.thumbnail" class="archives-row__poster">
            <img
                v-if="posterSrc"
                :src="posterSrc"
                alt=""
                loading="lazy"
                decoding="async"
                @error="useOriginal = true"
            />
            <span v-else class="archives-letterposter archives-letterposter--row">{{ view.film.title.slice(0, 1) }}</span>
        </td>
        <td v-if="display.title" data-label="Titre">
            <nuxt-link :to="`/film/${view.reference.id}`">{{ view.film.title }}</nuxt-link>
        </td>
        <td v-if="display.director" data-label="Cinéaste">{{ directors }}</td>
        <td v-if="display.year" data-label="Année">{{ view.film.year ?? "—" }}</td>
        <td v-if="display.country" data-label="Pays">{{ countries }}</td>
        <td v-if="display.duration" data-label="Durée">{{ view.film.duration ? `${view.film.duration} min` : "—" }}</td>
        <td v-if="display.language" data-label="Langue originale">{{ languages }}</td>
        <td v-if="display.sessionType" data-label="Type de séance">{{ sessionType }}</td>
        <td v-if="display.date" data-label="Date de projection">{{ formatArchiveDate(view.reference.startAt) }}</td>
    </tr>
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
    return proxyUrl(url, 120, 170)
})
const directors = computed(() => props.view.film.directors.join(", ") || "—")
const countries = computed(() => props.view.film.countries.map(code => getCountryName(code).value).join(", ") || "—")
const languages = computed(() => props.view.film.originalLanguages.join(", ") || "—")
const sessionType = computed(() => props.view.reference.sessionTypes.join(", ") || "—")
</script>
