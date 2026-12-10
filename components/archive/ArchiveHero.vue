<template>
    <section class="archives-hero" aria-label="Introduction">
        <div class="archives-hero__stills" aria-hidden="true">
            <template v-for="(image, index) in images" :key="index">
                <img
                    v-if="image"
                    :src="image"
                    alt=""
                    :class="['archives-hero__still', `archives-hero__still--${index + 1}`, { 'is-front': index === 1 && progress > 0.42 }]"
                />
            </template>
        </div>
        <h1 class="archives-hero__title">{{ title }}</h1>
        <div class="archives-search-slot">
            <Teleport to="body" :disabled="!pinned">
                <ArchiveSearch
                    :model-value="query"
                    :pinned="pinned"
                    @update:model-value="emit('update:query', $event)"
                    @submit="emit('submit')"
                />
            </Teleport>
        </div>
        <img class="archives-hero__crowd" src="/images/archives-crowd.png" alt="" />
    </section>
</template>

<script setup lang="ts">
defineProps<{
    title: string
    images: (string | null)[]
    query: string
    progress: number
    pinned: boolean
}>()

const emit = defineEmits<{
    "update:query": [value: string]
    submit: []
}>()
</script>
