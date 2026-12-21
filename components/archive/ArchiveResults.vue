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
                        <th
                            v-for="column in columns"
                            :key="column.key"
                            scope="col"
                            :aria-sort="sort.key === column.key ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none'"
                        >
                            <button
                                type="button"
                                class="archives-colsort"
                                :class="{'is-active': sort.key === column.key}"
                                @click="emit('sort', nextArchiveSort(sort, column.key))"
                            >
                                {{ column.label }}
                                <span v-if="sort.key === column.key" class="archives-sort-arrow" :class="`is-${sort.direction}`" aria-hidden="true"></span>
                            </button>
                        </th>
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
import {formatArchiveMonth, nextArchiveSort, type ArchiveFilmView, type ArchiveSort, type ArchiveSortKey} from "~/_utils/archiveCatalog"
import {ARCHIVE_LIST_COLUMNS, type ArchiveDisplayKey, type ArchiveMode} from "~/composables/useArchivePreferences"

const props = defineProps<{
    visible: ArchiveFilmView[]
    sort: ArchiveSort
    mode: ArchiveMode
    display: Record<ArchiveDisplayKey, boolean>
    hasMore: boolean
}>()

const emit = defineEmits<{
    load: []
    sort: [value: ArchiveSort]
}>()

const columns = computed(() => ARCHIVE_LIST_COLUMNS.filter((column): column is {key: ArchiveSortKey, label: string} => {
    return column.key !== "thumbnail" && column.key !== "duration" && props.display[column.key]
}))

const groups = computed(() => {
    if (props.sort.key !== "date") return [{label: "", films: props.visible}]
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
