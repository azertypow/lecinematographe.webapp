<template>
    <section id="archives-filters" class="archives-filters" aria-label="Filtres">
            <fieldset>
                <legend>Date de projection</legend>
                <div class="archives-scroll">
                    <div
                        ref="yearList"
                        class="archives-options"
                        tabindex="0"
                        @scroll="placeYearThumb"
                    >
                        <div class="archives-bullets">
                            <label v-for="year in facets.years" :key="year">
                                <input
                                    type="checkbox"
                                    :checked="filters.year === year"
                                    @change="emit('toggleYear', year)"
                                />
                                {{ year }}
                            </label>
                        </div>
                        <div v-if="filters.year && months.length" class="archives-months">
                            <p>{{ filters.months.length ? "Mois sélectionnés" : "Tous les mois" }}</p>
                            <div class="archives-bullets">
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
                    </div>
                    <div v-show="yearScrollable" class="archives-scroll__track" aria-hidden="true">
                        <div class="archives-scroll__thumb" :style="yearThumbStyle"></div>
                    </div>
                </div>
            </fieldset>

            <fieldset>
                <legend>Décennie du film</legend>
                <div class="archives-scroll">
                    <div
                        ref="decadeList"
                        class="archives-options"
                        tabindex="0"
                        @scroll="placeDecadeThumb"
                    >
                        <div class="archives-bullets">
                            <label v-for="decade in facets.decades" :key="decade">
                                <input
                                    type="checkbox"
                                    :checked="filters.decade === decade"
                                    @change="emit('toggleDecade', decade)"
                                />
                                Années {{ decade }}
                            </label>
                        </div>
                    </div>
                    <div v-show="decadeScrollable" class="archives-scroll__track" aria-hidden="true">
                        <div class="archives-scroll__thumb" :style="decadeThumbStyle"></div>
                    </div>
                </div>
            </fieldset>

        <fieldset>
            <legend>Pays de production</legend>
            <div class="archives-scroll">
                <div
                    ref="countryList"
                    class="archives-options"
                    tabindex="0"
                    @scroll="placeCountryThumb"
                >
                    <div class="archives-bullets">
                        <label v-for="country in facets.countries" :key="country.code">
                            <input
                                type="checkbox"
                                :checked="filters.countries.includes(country.code)"
                                @change="emit('toggleCountry', country.code)"
                            />
                            {{ country.label }}
                        </label>
                    </div>
                    <p v-if="facets.countries.length === 0" class="archives-options__empty">Aucun pays</p>
                </div>
                <div v-show="countryScrollable" class="archives-scroll__track" aria-hidden="true">
                    <div class="archives-scroll__thumb" :style="countryThumbStyle"></div>
                </div>
            </div>
        </fieldset>

        <fieldset class="archives-filters__sessions">
            <legend>Type de séance</legend>
            <div v-if="facets.sessionTypes.length" class="archives-options" tabindex="0">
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
            </div>
            <p v-else class="archives-options__empty">Aucun type de séance pour le moment.</p>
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
    toggleSessionType: [type: string]
}>()

const yearList = ref<HTMLElement | null>(null)
const decadeList = ref<HTMLElement | null>(null)
const countryList = ref<HTMLElement | null>(null)
const yearScrollable = ref(false)
const decadeScrollable = ref(false)
const countryScrollable = ref(false)
const thumbStyle = () => ({height: "32px", transform: "translateY(0px)"})
const yearThumbStyle = ref(thumbStyle())
const decadeThumbStyle = ref(thumbStyle())
const countryThumbStyle = ref(thumbStyle())
let listObserver: ResizeObserver | null = null
let listVisibility: MutationObserver | null = null

function placeThumb(list: HTMLElement | null, scrollable: typeof yearScrollable, style: typeof yearThumbStyle) {
    if (!list) return
    const overflow = list.scrollHeight - list.clientHeight
    scrollable.value = overflow > 2
    if (!scrollable.value) return
    const thumb = Math.max(32, list.clientHeight * (list.clientHeight / list.scrollHeight))
    const travel = Math.max(0, list.clientHeight - thumb)
    const top = (list.scrollTop / overflow) * travel
    style.value = {height: `${thumb}px`, transform: `translateY(${top}px)`}
}

function placeYearThumb() {
    placeThumb(yearList.value, yearScrollable, yearThumbStyle)
}

function placeDecadeThumb() {
    placeThumb(decadeList.value, decadeScrollable, decadeThumbStyle)
}

function placeCountryThumb() {
    placeThumb(countryList.value, countryScrollable, countryThumbStyle)
}

function placeScrollThumbs() {
    placeYearThumb()
    placeDecadeThumb()
    placeCountryThumb()
}

const months = computed(() => props.filters.year ? props.facets.monthsByYear[props.filters.year] || [] : [])

watch([() => props.facets.years, () => props.facets.decades, () => props.facets.countries, months], () => nextTick(placeScrollThumbs))

onMounted(() => {
    const lists = [yearList.value, decadeList.value, countryList.value].filter((list): list is HTMLElement => !!list)
    if (!lists.length) return
    listObserver = new ResizeObserver(() => placeScrollThumbs())
    for (const list of lists) {
        listObserver.observe(list)
        if (list.parentElement) listObserver.observe(list.parentElement)
    }
    const section = lists[0].closest(".archives-filters")
    if (section) {
        listObserver.observe(section)
        listVisibility = new MutationObserver(() => nextTick(placeScrollThumbs))
        listVisibility.observe(section, {attributes: true, attributeFilter: ["style", "class"]})
    }
    placeScrollThumbs()
})

onBeforeUnmount(() => {
    listObserver?.disconnect()
    listVisibility?.disconnect()
})
</script>
