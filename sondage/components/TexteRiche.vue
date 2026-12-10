<script setup lang="ts">
defineProps<{
  html: string
}>()
</script>

<template>
  <div v-if="html.trim()" class="lecture texte-riche" v-html="html" />
</template>
