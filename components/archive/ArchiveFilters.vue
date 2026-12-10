<template>
    <section id="archives-filters" class="archives-filters" aria-label="Filtres">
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

        <fieldset>
            <legend>Pays de production</legend>
            <input
                v-if="facets.countries.length > 8"
                v-model="countryQuery"
                class="archives-country-search"
                type="search"
                placeholder="Rechercher un pays"
                aria-label="Filtrer la liste des pays"
            />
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
            <button
                v-if="hiddenCountryCount > 0 && !countryQuery"
                type="button"
                class="archives-more"
                :aria-expanded="countriesOpen"
                @click="countriesOpen = !countriesOpen"
            >{{ countriesOpen ? "Voir moins" : `Voir ${hiddenCountryCount} autres pays` }}</button>
        </fieldset>

        <fieldset v-if="facets.sessionTypes.length">
            <legend>Type de séance</legend>
            <div class="archives-bullets">
                <label v-for="type in facets.sessionTypes" :key="type">
                    <input
                        type="checkbox"
                        :checked="filters.sessionTypes.includes(type)"
                        @change="emit('toggleSessionType', type)"
                    />
                    {{ type }}
                </label>
            </div>
        </fieldset>

        <fieldset v-if="facets.languages.length">
            <legend>Langue originale</legend>
            <div class="archives-bullets">
                <label v-for="language in facets.languages" :key="language">
                    <input
                        type="checkbox"
                        :checked="filters.languages.includes(language)"
                        @change="emit('toggleLanguage', language)"
                    />
                    {{ language }}
                </label>
            </div>
        </fieldset>
    </section>
</template>

<script setup lang="ts">
import {monthName, type ArchiveFacets, type ArchiveFilters} from "~/_utils/archiveCatalog"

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
const countriesOpen = ref(false)
const countryQuery = ref("")

const visibleDecades = computed(() => decadesOpen.value ? props.facets.decades : props.facets.decades.slice(0, 5))
const months = computed(() => props.filters.year ? props.facets.monthsByYear[props.filters.year] || [] : [])

const filteredCountries = computed(() => {
    const needle = countryQuery.value.trim().toLocaleLowerCase("fr")
    if (!needle) return props.facets.countries
    return props.facets.countries.filter(country => country.label.toLocaleLowerCase("fr").includes(needle))
})

const visibleCountries = computed(() => {
    if (countryQuery.value.trim() || countriesOpen.value) return filteredCountries.value
    return filteredCountries.value.slice(0, 8)
})

const hiddenCountryCount = computed(() => Math.max(0, props.facets.countries.length - 8))
</script>
