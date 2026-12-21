<template>
    <nuxt-link class="archives-card" :to="archivePreviewFilmPath(view.reference.id)" :aria-label="view.film.title">
        <img
            v-if="display.thumbnail && posterSrc"
            :src="posterSrc"
            :alt="display.title ? '' : view.film.title"
            loading="lazy"
            decoding="async"
            @error="useOriginal = true"
        />
        <span v-else-if="display.thumbnail" class="archives-letterposter">{{ view.film.title }}</span>
        <strong>{{ view.film.title }}</strong>
        <small>{{ directors }}</small>
        <small>{{ formatArchiveDate(view.reference.startAt) }}</small>
    </nuxt-link>
</template>

<script setup lang="ts">
import {formatArchiveDate, type ArchiveFilmView} from "~/_utils/archiveCatalog"
import {archivePreviewFilmPath} from "~/_utils/archivePreview"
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
</script>
