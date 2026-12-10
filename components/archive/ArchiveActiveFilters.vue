<template>
    <div v-if="chips.length" class="archives-active" aria-label="Filtres actifs">
        <button
            v-for="chip in chips"
            :key="chip.id"
            type="button"
            :aria-label="`Retirer ${chip.label}`"
            @click="chip.remove()"
        >{{ chip.label }} ×</button>
        <button type="button" class="archives-reset" @click="emit('reset')">Tout réinitialiser</button>
    </div>
</template>

<script setup lang="ts">
import {getCountryName} from "~/_utils/getCountryName"
import {monthName, type ArchiveFacets, type ArchiveFilters} from "~/_utils/archiveCatalog"

const props = defineProps<{
    filters: ArchiveFilters
    facets: ArchiveFacets
}>()

const emit = defineEmits<{
    reset: []
    toggleYear: [year: number]
    toggleMonth: [month: number]
    toggleDecade: [decade: number]
    toggleCountry: [code: string]
    toggleLanguage: [language: string]
    toggleSessionType: [type: string]
}>()

const chips = computed(() => {
    const items: {id: string, label: string, remove: () => void}[] = []
    if (props.filters.year != null && props.filters.months.length === 0) {
        const year = props.filters.year
        items.push({id: `year-${year}`, label: String(year), remove: () => emit("toggleYear", year)})
    }
    for (const month of [...props.filters.months].sort((a, b) => a - b)) {
        items.push({
            id: `month-${month}`,
            label: `${monthName(month)} ${props.filters.year}`,
            remove: () => emit("toggleMonth", month),
        })
    }
    if (props.filters.decade != null) {
        const decade = props.filters.decade
        items.push({id: `decade-${decade}`, label: `Années ${decade}`, remove: () => emit("toggleDecade", decade)})
    }
    for (const code of props.filters.countries) {
        const label = props.facets.countries.find(country => country.code === code)?.label || getCountryName(code).value
        items.push({id: `country-${code}`, label, remove: () => emit("toggleCountry", code)})
    }
    for (const type of props.filters.sessionTypes) {
        items.push({id: `type-${type}`, label: type, remove: () => emit("toggleSessionType", type)})
    }
    for (const language of props.filters.languages) {
        items.push({id: `language-${language}`, label: language, remove: () => emit("toggleLanguage", language)})
    }
    return items
})
</script>
