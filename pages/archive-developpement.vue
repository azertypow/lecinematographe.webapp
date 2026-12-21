<template>
    <div class="archives">
        <ArchiveHero
            :title="hero.title"
            :images="hero.images"
            :query="queryInput"
            :progress="archiveProgress"
            :placement="searchPlacement"
            @update:query="queryInput = $event"
            @submit="scrollToResults"
        />

        <section id="archives-collection" class="archives-collection" :class="{'is-list': mode === 'list'}" aria-label="Films archivés">
            <p v-if="status === 'loading' && !films" class="archives-empty">Chargement des archives…</p>
            <p v-else-if="status === 'error'" class="archives-empty">Les archives sont momentanément indisponibles.</p>
            <template v-else>
                <p v-if="fromCache" class="archives-notice">
                    Les archives affichées proviennent de la dernière consultation enregistrée. La mise à jour est momentanément indisponible.
                </p>
                <div ref="controls">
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
                </div>
                <ArchiveDisplaySettings
                    v-if="mode === 'list'"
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
                    @sort="sort = $event"
                />
            </template>
        </section>
        <button
            v-show="showTop"
            type="button"
            class="archives-top"
            aria-label="Retour aux filtres"
            @click="scrollToFilters"
        ><span aria-hidden="true"></span></button>
        <ArchiveMenu />
    </div>
</template>

<script setup lang="ts">
import type {ArchiveHero} from "~/_utils/apiCms"
import {fetchArchiveHero} from "~/_utils/apiCms"
import ArchiveMenu from "~/components/archive/ArchiveMenu.vue"
import {
    archiveFacets,
    emptyArchiveFilters,
    defaultArchiveSort,
    filmCountLabel,
    queryArchive,
    type ArchiveFilters,
    type ArchiveSort,
} from "~/_utils/archiveCatalog"
import {useArchiveLogoProgress} from "~/composables/states"
import {ARCHIVE_PREVIEW_SESSION_URL} from "~/_utils/archivePreview"

useHead({
    title: "Archives — Le Cinématographe",
    meta: [
        {name: "robots", content: "noindex, nofollow, noarchive"},
        {name: "googlebot", content: "noindex, nofollow, noarchive"},
    ],
})

if (import.meta.client && !import.meta.dev) {
    try {
        const session = await fetch(ARCHIVE_PREVIEW_SESSION_URL, {credentials: "same-origin"})
        if (!session.ok) window.location.replace("/archive-developpement")
    } catch {
        window.location.replace("/archive-developpement")
    }
}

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
const sort = ref<ArchiveSort>(defaultArchiveSort())
const queryInput = ref("")
const query = ref("")
const searchPlacement = ref<"rest" | "parallax" | "docked">("rest")
const showTop = ref(false)
const controls = ref<HTMLElement | null>(null)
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

function scrollToFilters() {
    const target = controls.value
    if (!target) return
    const header = document.querySelector<HTMLElement>(".v-app-header")
    const offset = (header?.getBoundingClientRect().height ?? 0) + 12
    const top = target.getBoundingClientRect().top + window.scrollY - offset
    window.scrollTo({top: Math.max(0, top), behavior: "smooth"})
}

function placeCrowd(reduce: boolean) {
    const hero = document.querySelector<HTMLElement>(".archives-hero")
    const root = document.querySelector<HTMLElement>(".archives")
    if (!hero || !root) return
    const shift = reduce ? 0 : Math.min(hero.offsetHeight, Math.max(0, window.scrollY))
    root.style.setProperty("--archives-crowd-shift", `${Math.round(shift)}px`)
}

function onScroll() {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const distance = window.innerWidth <= 700 ? 72 : 130
    const next = Math.min(1, Math.max(0, window.scrollY / distance))
    archiveProgress.value = reduce ? (next > 0.45 ? 1 : 0) : next
    placeCrowd(reduce)
    placeSearch()
    showTop.value = (controls.value?.getBoundingClientRect().bottom ?? 1) < 0
}

function placeSearch() {
    const slot = document.querySelector<HTMLElement>(".archives-search-slot")
    const bar = document.querySelector<HTMLElement>(".archives-bar")
    if (!slot || !bar) return
    const scrollY = window.scrollY
    const narrow = window.innerWidth <= 700
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const drift = reduce ? 0 : Math.min(narrow ? 108 : 176, scrollY * (narrow ? 0.18 : 0.24))
    const height = narrow ? 48 : 46
    const dockGap = narrow ? 28 : 40
    const parallaxTop = slot.getBoundingClientRect().top + scrollY + drift
    const dockTop = bar.getBoundingClientRect().top - dockGap - height
    if (scrollY <= 1) {
        searchPlacement.value = "rest"
        return
    }
    document.documentElement.style.setProperty(
        "--archives-search-top",
        `${Math.round(dockTop <= parallaxTop ? dockTop : parallaxTop)}px`,
    )
    searchPlacement.value = dockTop <= parallaxTop ? "docked" : "parallax"
}

function onPointerMove(event: PointerEvent) {
    if (event.pointerType === "touch") return
    const control = (event.target as HTMLElement | null)?.closest<HTMLElement>(
        ".archives-bar button:not(.archives-sort__option), .archives-years button, .archives-active button, .archives-filters .archives-bullets > button, .archives-display summary",
    )
    if (!control) return
    const rect = control.getBoundingClientRect()
    control.style.setProperty("--light-x", `${((event.clientX - rect.left) / rect.width) * 100}%`)
    control.style.setProperty("--light-y", `${((event.clientY - rect.top) / rect.height) * 100}%`)
}

onMounted(() => {
    load()
    fetchArchiveHero().then(value => {
        hero.value = value
    })
    onScroll()
    window.addEventListener("scroll", onScroll, {passive: true})
    window.addEventListener("resize", onScroll)
    window.addEventListener("pointermove", onPointerMove, {passive: true})
    document.querySelector(".archives")?.addEventListener("transitionend", onScroll)
})

onBeforeUnmount(() => {
    clearTimeout(queryTimer)
    window.removeEventListener("scroll", onScroll)
    window.removeEventListener("resize", onScroll)
    window.removeEventListener("pointermove", onPointerMove)
    document.querySelector(".archives")?.removeEventListener("transitionend", onScroll)
    archiveProgress.value = 0
})
</script>

<style lang="scss">
@import "@/assets/style/archives.scss";
</style>
