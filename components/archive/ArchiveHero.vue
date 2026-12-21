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
            <Teleport to="body" :disabled="placement === 'rest'">
                <ArchiveSearch
                    :model-value="query"
                    :placement="placement"
                    @update:model-value="emit('update:query', $event)"
                    @submit="emit('submit')"
                />
            </Teleport>
        </div>
        <img class="archives-hero__crowd archives-hero__crowd--back" src="/images/archives-fond-second.png" alt="" />
        <img class="archives-hero__crowd archives-hero__crowd--front" src="/images/archives-fond-premier.png" alt="" />
    </section>
</template>

<script setup lang="ts">
defineProps<{
    title: string
    images: (string | null)[]
    query: string
    progress: number
    placement: "rest" | "parallax" | "docked"
}>()

const emit = defineEmits<{
    "update:query": [value: string]
    submit: []
}>()
</script>
