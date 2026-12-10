<template>
    <section id="archives-filters" class="archives-filters" aria-label="Filtres">
        <div class="archives-filters__dates">
            <fieldset>
                <legend>Date de projection</legend>
                <div class="archives-years">
                    <button
                        v-for="year in facets.years"
                        :key="year"
                        type="button"
                        :aria-pressed="filters.year === year"
                        @click="emit('toggleYear', year)"
                    >{{ year }}</button>
                </div>
                <div v-if="filters.year && months.length" class="archives-months">
                    <p>{{ filters.months.length ? "Mois sélectionnés" : "Tous les mois" }}</p>
                    <div class="archives-month-grid">
                        <label v-for="month in months" :key="month">
                            <input
                                type="checkbox"
                                :checked="filters.months.includes(month)"
                                @change="emit('toggleMonth', month)"
                            />
                            {{ monthName(month) }}
                        </label>
                    </div>
                </div>
            </fieldset>

            <fieldset>
                <legend>Décennie du film</legend>
                <div class="archives-bullets">
                    <button
                        v-for="decade in visibleDecades"
                        :key="decade"
                        type="button"
                        :aria-pressed="filters.decade === decade"
                        @click="emit('toggleDecade', decade)"
                    >Années {{ decade }}</button>
                </div>
                <button
                    v-if="facets.decades.length > 5"
                    type="button"
                    class="archives-more"
                    :aria-expanded="decadesOpen"
                    @click="decadesOpen = !decadesOpen"
                >{{ decadesOpen ? "Voir moins" : `Voir ${facets.decades.length - 5} autres…` }}</button>
            </fieldset>
        </div>

        <fieldset>
            <legend>Pays de production</legend>
            <input
                v-model="countryQuery"
                class="archives-option-search"
                type="search"
                placeholder="Rechercher un pays"
                aria-label="Filtrer la liste des pays"
            />
            <div class="archives-options" tabindex="0">
                <div class="archives-bullets">
                    <label v-for="country in visibleCountries" :key="country.code">
                        <input
                            type="checkbox"
                            :checked="filters.countries.includes(country.code)"
                            @change="emit('toggleCountry', country.code)"
                        />
                        {{ country.label }}
                    </label>
                </div>
                <p v-if="visibleCountries.length === 0" class="archives-options__empty">Aucun pays</p>
            </div>
        </fieldset>

        <fieldset v-if="facets.languages.length">
            <legend>Langue originale</legend>
            <input
                v-model="languageQuery"
                class="archives-option-search"
                type="search"
                placeholder="Rechercher une langue"
                aria-label="Filtrer la liste des langues"
            />
            <div class="archives-options" tabindex="0">
                <div class="archives-bullets">
                    <label v-for="language in visibleLanguages" :key="language">
                        <input
                            type="checkbox"
                            :checked="filters.languages.includes(language)"
                            @change="emit('toggleLanguage', language)"
                        />
                        {{ language }}
                    </label>
                </div>
                <p v-if="visibleLanguages.length === 0" class="archives-options__empty">Aucune langue</p>
            </div>
        </fieldset>

        <fieldset v-if="facets.sessionTypes.length" class="archives-filters__sessions">
            <legend>Type de séance</legend>
            <div class="archives-options" tabindex="0">
                <div class="archives-bullets">
                    <label v-for="type in visibleSessionTypes" :key="type">
                        <input
                            type="checkbox"
                            :checked="filters.sessionTypes.includes(type)"
                            @change="emit('toggleSessionType', type)"
                        />
                        {{ type }}
                    </label>
                </div>
            </div>
        </fieldset>
    </section>
</template>

<script setup lang="ts">
import {monthName, normalizeSearch, type ArchiveFacets, type ArchiveFilters} from "~/_utils/archiveCatalog"

const props = defineProps<{
    facets: ArchiveFacets
    filters: ArchiveFilters
}>()

const emit = defineEmits<{
    toggleYear: [year: number]
    toggleMonth: [month: number]
    toggleDecade: [decade: number]
    toggleCountry: [code: string]
    toggleLanguage: [language: string]
    toggleSessionType: [type: string]
}>()

const decadesOpen = ref(false)
const countryQuery = ref("")
const languageQuery = ref("")

const visibleDecades = computed(() => decadesOpen.value ? props.facets.decades : props.facets.decades.slice(0, 5))
const months = computed(() => props.filters.year ? props.facets.monthsByYear[props.filters.year] || [] : [])

function orderedOptions<T>(options: T[], selected: string[], query: string, label: (option: T) => string, value: (option: T) => string): T[] {
    const needle = normalizeSearch(query)
    const visible = options.filter(option => !needle || normalizeSearch(label(option)).includes(needle))
    const chosen = new Set(selected)
    return [
        ...visible.filter(option => chosen.has(value(option))),
        ...visible.filter(option => !chosen.has(value(option))),
    ]
}

const visibleCountries = computed(() => orderedOptions(
    props.facets.countries,
    props.filters.countries,
    countryQuery.value,
    country => country.label,
    country => country.code,
))

const visibleLanguages = computed(() => orderedOptions(
    props.facets.languages,
    props.filters.languages,
    languageQuery.value,
    language => language,
    language => language,
))

const visibleSessionTypes = computed(() => orderedOptions(
    props.facets.sessionTypes,
    props.filters.sessionTypes,
    "",
    type => type,
    type => type,
))
</script>
