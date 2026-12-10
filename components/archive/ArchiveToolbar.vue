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
        <label class="archives-sort">
            <span>Trier par</span>
            <select :value="sort" aria-label="Trier par" @change="emit('update:sort', ($event.target as HTMLSelectElement).value as ArchiveSort)">
                <option value="date">Date de projection</option>
                <option value="title">Titre A–Z</option>
            </select>
        </label>
        <div class="archives-modes" aria-label="Affichage">
            <button type="button" :aria-pressed="mode === 'grid'" @click="emit('update:mode', 'grid')">Grille</button>
            <button type="button" :aria-pressed="mode === 'list'" @click="emit('update:mode', 'list')">Liste</button>
        </div>
    </div>
</template>

<script setup lang="ts">
import type {ArchiveSort} from "~/_utils/archiveCatalog"
import type {ArchiveMode} from "~/composables/useArchivePreferences"

defineProps<{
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
</script>
