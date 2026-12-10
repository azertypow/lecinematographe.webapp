<template>
    <div class="archives-display">
        <details ref="panel">
            <summary>Personnaliser les colonnes</summary>
            <div class="archives-display__panel">
                <label v-for="field in ARCHIVE_CUSTOM_COLUMNS" :key="field.key">
                    <input
                        type="checkbox"
                        :checked="display[field.key]"
                        @change="emit('toggle', field.key)"
                    />
                    {{ field.label }}
                </label>
                <button type="button" @click="emit('reset')">Rétablir l'affichage par défaut</button>
            </div>
        </details>
    </div>
</template>

<script setup lang="ts">
import {ARCHIVE_CUSTOM_COLUMNS, type ArchiveDisplayKey} from "~/composables/useArchivePreferences"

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
