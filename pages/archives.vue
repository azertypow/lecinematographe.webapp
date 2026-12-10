<template>
    <div class="archives">
        <ArchiveHero
            :title="hero.title"
            :images="hero.images"
            :query="queryInput"
            :progress="archiveProgress"
            @update:query="queryInput = $event"
            @submit="scrollToResults"
        />

        <section id="archives-collection" class="archives-collection" aria-label="Films archivés">
            <p v-if="status === 'loading' && !films" class="archives-empty">Chargement des archives…</p>
            <p v-else-if="status === 'error'" class="archives-empty">Les archives sont momentanément indisponibles.</p>
            <template v-else>
                <p v-if="fromCache" class="archives-notice">
                    Les archives affichées proviennent de la dernière consultation enregistrée. La mise à jour est momentanément indisponible.
                </p>
                <ArchiveToolbar
                    :count-label="filmCountLabel(views.length)"
                    :sort="sort"
                    :mode="mode"
                    :filters-open="filtersOpen"
                    @toggle-filters="filtersOpen = !filtersOpen"
                    @update:sort="sort = $event"
                    @update:mode="mode = $event"
                />
                <ArchiveFilters
                    v-show="filtersOpen"
                    :facets="facets"
                    :filters="filters"
                    @toggle-year="toggleYear"
                    @toggle-month="toggleMonth"
                    @toggle-decade="toggleDecade"
                    @toggle-country="toggleValue(filters.countries, $event)"
                    @toggle-language="toggleValue(filters.languages, $event)"
                    @toggle-session-type="toggleValue(filters.sessionTypes, $event)"
                />
                <ArchiveActiveFilters
                    :filters="filters"
                    :facets="facets"
                    @reset="resetFilters"
                    @toggle-year="toggleYear"
                    @toggle-month="toggleMonth"
                    @toggle-decade="toggleDecade"
                    @toggle-country="toggleValue(filters.countries, $event)"
                    @toggle-language="toggleValue(filters.languages, $event)"
                    @toggle-session-type="toggleValue(filters.sessionTypes, $event)"
                />
                <ArchiveDisplaySettings
                    v-if="mode === 'grid'"
                    :display="display"
                    @toggle="toggleField"
                    @reset="resetDisplay"
                />
                <p v-if="films && views.length === 0" class="archives-empty">Aucun film ne correspond à cette recherche.</p>
                <ArchiveResults
                    v-else-if="views.length"
                    :visible="visibleViews"
                    :sort="sort"
                    :mode="mode"
                    :display="display"
                    :has-more="visibleCount < views.length"
                    @load="loadMore"
                />
            </template>
        </section>
    </div>
</template>

<script setup lang="ts">
import type {ArchiveHero} from "~/_utils/apiCms"
import {fetchArchiveHero} from "~/_utils/apiCms"
import {
    archiveFacets,
    emptyArchiveFilters,
    filmCountLabel,
    queryArchive,
    type ArchiveFilters,
    type ArchiveSort,
} from "~/_utils/archiveCatalog"
import {useArchiveLogoProgress} from "~/composables/states"

useHead({title: "Archives — Le Cinématographe"})

const PAGE_SIZE = 30
const {films, status, fromCache, load} = useArchiveCatalog()
const {mode, display, toggleField, resetDisplay} = useArchivePreferences()
const archiveProgress = useArchiveLogoProgress()

const hero = ref<ArchiveHero>({
    title: "Les archives du Cinématographe",
    images: [null, null, null, null, null, null],
})
const filters = reactive<ArchiveFilters>(emptyArchiveFilters())
const filtersOpen = ref(false)
const sort = ref<ArchiveSort>("date")
const queryInput = ref("")
const query = ref("")
const visibleCount = ref(PAGE_SIZE)
let queryTimer: ReturnType<typeof setTimeout> | undefined

watch(queryInput, value => {
    clearTimeout(queryTimer)
    queryTimer = setTimeout(() => {
        query.value = value
    }, 120)
})

const facets = computed(() => archiveFacets(films.value || []))
const views = computed(() => queryArchive(films.value || [], filters, query.value, sort.value))
const visibleViews = computed(() => views.value.slice(0, visibleCount.value))

watch([query, sort, () => JSON.stringify(filters)], () => {
    visibleCount.value = PAGE_SIZE
})

function loadMore() {
    visibleCount.value = Math.min(views.value.length, visibleCount.value + PAGE_SIZE)
}

function toggleValue(list: string[], value: string) {
    const index = list.indexOf(value)
    if (index >= 0) list.splice(index, 1)
    else list.push(value)
}

function toggleYear(year: number) {
    if (filters.year === year) {
        filters.year = null
        filters.months = []
        return
    }
    filters.year = year
    filters.months = []
}

function toggleMonth(month: number) {
    filters.months = filters.months.includes(month)
        ? filters.months.filter(item => item !== month)
        : [...filters.months, month]
}

function toggleDecade(decade: number) {
    filters.decade = filters.decade === decade ? null : decade
}

function resetFilters() {
    filters.year = null
    filters.months = []
    filters.decade = null
    filters.countries = []
    filters.languages = []
    filters.sessionTypes = []
}

function scrollToResults() {
    document.getElementById("archives-collection")?.scrollIntoView({behavior: "smooth", block: "start"})
}

function onScroll() {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const distance = window.innerWidth <= 700 ? 72 : 130
    const next = Math.min(1, Math.max(0, window.scrollY / distance))
    archiveProgress.value = reduce ? (next > 0.45 ? 1 : 0) : next
}

onMounted(() => {
    load()
    fetchArchiveHero().then(value => {
        hero.value = value
    })
    onScroll()
    window.addEventListener("scroll", onScroll, {passive: true})
    window.addEventListener("resize", onScroll)
})

onBeforeUnmount(() => {
    clearTimeout(queryTimer)
    window.removeEventListener("scroll", onScroll)
    window.removeEventListener("resize", onScroll)
    archiveProgress.value = 0
})
</script>

<style lang="scss">
@import "@/assets/style/archives.scss";
</style>
