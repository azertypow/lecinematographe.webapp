<template>
    <div class="archives-results">
        <template v-if="mode === 'grid'">
            <section v-for="group in groups" :key="group.label || 'films'">
                <h2 v-if="group.label" class="archives-month">{{ group.label }}</h2>
                <div class="archives-cards">
                    <ArchiveFilmCard
                        v-for="view in group.films"
                        :key="view.film.id"
                        :view="view"
                        :display="display"
                    />
                </div>
            </section>
        </template>
        <div v-else class="archives-table-scroll" tabindex="0">
            <table aria-label="Films archivés">
                <thead>
                    <tr>
                        <th v-if="display.thumbnail" scope="col"><span class="archives-sr">Affiche</span></th>
                        <th v-if="display.title" scope="col">Titre</th>
                        <th v-if="display.director" scope="col">Cinéaste</th>
                        <th v-if="display.year" scope="col">Année</th>
                        <th v-if="display.country" scope="col">Pays</th>
                        <th v-if="display.duration" scope="col">Durée</th>
                        <th v-if="display.language" scope="col">Langue originale</th>
                        <th v-if="display.sessionType" scope="col">Type de séance</th>
                        <th v-if="display.date" scope="col">Date de projection</th>
                    </tr>
                </thead>
                <tbody>
                    <ArchiveFilmRow
                        v-for="view in visible"
                        :key="view.film.id"
                        :view="view"
                        :display="display"
                    />
                </tbody>
            </table>
        </div>
        <div v-if="hasMore" ref="sentinel" class="archives-sentinel"></div>
        <button v-if="hasMore" type="button" class="archives-more archives-load" @click="emit('load')">Charger plus</button>
    </div>
</template>

<script setup lang="ts">
import {formatArchiveMonth, type ArchiveFilmView, type ArchiveSort} from "~/_utils/archiveCatalog"
import type {ArchiveDisplayKey, ArchiveMode} from "~/composables/useArchivePreferences"

const props = defineProps<{
    visible: ArchiveFilmView[]
    sort: ArchiveSort
    mode: ArchiveMode
    display: Record<ArchiveDisplayKey, boolean>
    hasMore: boolean
}>()

const emit = defineEmits<{load: []}>()

const groups = computed(() => {
    if (props.sort !== "date") return [{label: "", films: props.visible}]
    const grouped: {label: string, films: ArchiveFilmView[]}[] = []
    for (const view of props.visible) {
        const label = formatArchiveMonth(view.reference.startAt)
        const last = grouped.at(-1)
        if (last && last.label === label) last.films.push(view)
        else grouped.push({label, films: [view]})
    }
    return grouped
})

const sentinel = ref<HTMLElement | null>(null)
let observer: IntersectionObserver | null = null
let busy = false

function nearBottom() {
    if (!sentinel.value) return false
    return sentinel.value.getBoundingClientRect().top < window.innerHeight + 480
}

async function fill() {
    if (busy || !props.hasMore) return
    busy = true
    let steps = 0
    try {
        while (props.hasMore && nearBottom() && steps < 6) {
            emit("load")
            steps += 1
            await nextTick()
        }
    } finally {
        busy = false
    }
}

function observe() {
    observer?.disconnect()
    if (!sentinel.value || !props.hasMore) return
    observer = new IntersectionObserver(() => { fill() }, {rootMargin: "480px"})
    observer.observe(sentinel.value)
}

onMounted(observe)
watch(() => [props.hasMore, props.visible.length, props.mode, props.sort], () => nextTick(observe))
onBeforeUnmount(() => observer?.disconnect())
</script>
