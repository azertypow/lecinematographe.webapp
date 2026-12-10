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
        <ArchiveSearch
            :model-value="query"
            @update:model-value="emit('update:query', $event)"
            @submit="emit('submit')"
        />
        <img class="archives-hero__crowd" src="/images/archives-crowd.png" alt="" />
    </section>
</template>

<script setup lang="ts">
defineProps<{
    title: string
    images: (string | null)[]
    query: string
    progress: number
}>()

const emit = defineEmits<{
    "update:query": [value: string]
    submit: []
}>()
</script>
