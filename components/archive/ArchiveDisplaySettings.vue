<template>
    <div class="archives-display">
        <details ref="panel">
            <summary>Personnaliser les colonnes</summary>
            <div class="archives-display__panel">
                <div v-for="(group, index) in columnGroups" :key="index" class="archives-display__col">
                    <label v-for="key in group" :key="key">
                        <input
                            type="checkbox"
                            :checked="display[key]"
                            @change="emit('toggle', key)"
                        />
                        {{ fieldByKey[key].label }}
                    </label>
                </div>
                <button type="button" @click="emit('reset')">Rétablir l'affichage par défaut</button>
            </div>
        </details>
    </div>
</template>

<script setup lang="ts">
import {ARCHIVE_CUSTOM_COLUMNS, type ArchiveDisplayKey} from "~/composables/useArchivePreferences"

const columnGroups: ArchiveDisplayKey[][] = [
    ["title", "date", "director", "sessionType"],
    ["country", "language", "year"],
]

const fieldByKey = Object.fromEntries(ARCHIVE_CUSTOM_COLUMNS.map(field => [field.key, field])) as Record<ArchiveDisplayKey, {key: ArchiveDisplayKey, label: string}>

defineProps<{
    display: Record<ArchiveDisplayKey, boolean>
}>()

const emit = defineEmits<{
    toggle: [key: ArchiveDisplayKey]
    reset: []
}>()

const panel = ref<HTMLDetailsElement | null>(null)

function onKeydown(event: KeyboardEvent) {
    if (event.key === "Escape" && panel.value?.open) {
        panel.value.open = false
        panel.value.querySelector("summary")?.focus()
    }
}

onMounted(() => window.addEventListener("keydown", onKeydown))
onBeforeUnmount(() => window.removeEventListener("keydown", onKeydown))
</script>
