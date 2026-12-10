<template>
    <tr>
        <td class="archives-row__poster">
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
        <td data-label="Titre">
            <nuxt-link :to="`/film/${view.reference.id}`">{{ view.film.title }}</nuxt-link>
        </td>
        <td data-label="Cinéaste">{{ directors }}</td>
        <td data-label="Date de projection">{{ formatArchiveDate(view.reference.startAt) }}</td>
    </tr>
</template>

<script setup lang="ts">
import {formatArchiveDate, type ArchiveFilmView} from "~/_utils/archiveCatalog"
import {proxyUrl} from "~/_utils/proxyUrl"

const props = defineProps<{
    view: ArchiveFilmView
}>()

const useOriginal = ref(false)
const posterSrc = computed(() => {
    const url = props.view.film.posterUrl
    if (!url) return ""
    if (useOriginal.value) return url
    return proxyUrl(url, 120, 170)
})
const directors = computed(() => props.view.film.directors.join(", ") || "—")
</script>
