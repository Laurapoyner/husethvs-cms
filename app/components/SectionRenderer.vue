
<script setup>// Modtager en liste af indholdsmoduler
defineProps({
  sections: {
    type: Array,
    default: () => []
  }
})</script>

<template>
    <!-- Viser det rigtige modul ud fra dets type -->
    <template v-for="section in sections" :key="section.id">

        <HeroSection v-if="section.type === 'hero'"
                     :title="section.title"
                     :description="section.text"
                     :image="section.image" />

        <ImageTextSection v-else-if="section.type === 'imageText'"
                          :title="section.title"
                          :text="section.text"
                          :image="section.image"
                          :image-position="section.imagePosition" />

        <TextSection v-else-if="section.type === 'text'"
                     :title="section.title"
                     :text="section.text" />

    </template>
</template>
