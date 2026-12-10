<template>
    <div class="archives-bar">
        <button
            type="button"
            class="archives-filter-toggle"
            :aria-expanded="filtersOpen"
            aria-controls="archives-filters"
            @click="emit('toggleFilters')"
        >
            <svg class="archives-filter-icon" viewBox="0 0 66 66" aria-hidden="true">
                <path d="M10 3v31m0 18v11M33 3v10m0 18v32M56 3v31m0 18v11"/>
                <circle cx="10" cy="43" r="9"/>
                <circle cx="33" cy="22" r="9"/>
                <circle cx="56" cy="43" r="9"/>
            </svg>
            <span>Filtrer</span>
        </button>
        <span class="archives-count" aria-live="polite">{{ countLabel }}</span>
        <div ref="sortRoot" class="archives-sort" @focusout="onSortFocusOut">
            <span class="archives-sort__label">Trier par</span>
            <button
                type="button"
                class="archives-sort__trigger"
                :aria-expanded="sortOpen"
                aria-haspopup="listbox"
                aria-controls="archives-sort-options"
                :aria-label="`Trier par · ${sortLabel}`"
                @click.stop="sortOpen = !sortOpen"
                @keydown="onSortKeydown"
            >{{ sortLabel }}</button>
            <div
                v-if="sortOpen"
                id="archives-sort-options"
                class="archives-sort__panel"
                role="listbox"
                aria-label="Trier par"
            >
                <button
                    v-for="option in sortOptions"
                    :key="option.value"
                    type="button"
                    class="archives-sort__option"
                    role="option"
                    :aria-selected="sort.key === option.key"
                    @click="chooseSort(option.key)"
                >
                    {{ option.label }}
                    <span v-if="sort.key === option.key" class="archives-sort-arrow" :class="`is-${sort.direction}`" aria-hidden="true"></span>
                </button>
            </div>
        </div>
        <div class="archives-modes" aria-label="Affichage">
            <button type="button" :aria-pressed="mode === 'grid'" @click="emit('update:mode', 'grid')">Grille</button>
            <button type="button" :aria-pressed="mode === 'list'" @click="emit('update:mode', 'list')">Liste</button>
        </div>
    </div>
</template>

<script setup lang="ts">
import {ARCHIVE_SORT_COLUMNS, nextArchiveSort, type ArchiveSort, type ArchiveSortKey} from "~/_utils/archiveCatalog"
import type {ArchiveMode} from "~/composables/useArchivePreferences"

const props = defineProps<{
    countLabel: string
    sort: ArchiveSort
    mode: ArchiveMode
    filtersOpen: boolean
}>()

const emit = defineEmits<{
    toggleFilters: []
    "update:sort": [value: ArchiveSort]
    "update:mode": [value: ArchiveMode]
}>()

const sortOptions = ARCHIVE_SORT_COLUMNS

const sortRoot = ref<HTMLElement | null>(null)
const sortOpen = ref(false)
const sortLabel = computed(() => sortOptions.find(option => option.key === props.sort.key)?.label || "Date de projection")

function chooseSort(key: ArchiveSortKey) {
    emit("update:sort", nextArchiveSort(props.sort, key))
    sortOpen.value = false
    sortRoot.value?.querySelector("button")?.focus()
}

function onSortFocusOut(event: FocusEvent) {
    const next = event.relatedTarget as Node | null
    if (!next || sortRoot.value?.contains(next)) return
    sortOpen.value = false
}

async function onSortKeydown(event: KeyboardEvent) {
    if (event.key === "Escape") {
        sortOpen.value = false
        return
    }
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return
    event.preventDefault()
    if (!sortOpen.value) sortOpen.value = true
    await nextTick()
    const options = [...(sortRoot.value?.querySelectorAll(".archives-sort__option") || [])] as HTMLButtonElement[]
    const index = options.indexOf(document.activeElement as HTMLButtonElement)
    const next = index < 0
        ? (event.key === "ArrowUp" || event.key === "End" ? options.length - 1 : 0)
        : event.key === "Home"
            ? 0
            : event.key === "End"
                ? options.length - 1
                : (index + (event.key === "ArrowDown" ? 1 : -1) + options.length) % options.length
    options[next]?.focus()
}

function onDocumentClick(event: MouseEvent) {
    if (!sortRoot.value?.contains(event.target as Node)) sortOpen.value = false
}

onMounted(() => document.addEventListener("click", onDocumentClick))
onBeforeUnmount(() => document.removeEventListener("click", onDocumentClick))
</script>
