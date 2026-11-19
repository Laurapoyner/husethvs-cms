
<script setup>// Indholdet modtages fra den overordnede side
defineProps({
  title: {
    type: String,
    default: ''
  },
  text: {
    type: String,
    default: ''
  },
  image: {
    type: String,
    default: ''
  }
})</script>

<template>
    <section class="image-text">
        <div class="image-container">
            <img v-if="image" :src="image" :alt="title" />
        </div>

        <div class="text-container">
            <h2>{{ title }}</h2>
            <p>{{ text }}</p>
        </div>
    </section>
</template>

<style scoped>
    .image-text {
        display: grid;
        grid-template-columns: 1fr 1fr;
        align-items: center;
        gap: var(--spacing-large);
        padding: var(--spacing-large);
    }

    .image-container img {
        width: 100%;
        height: auto;
        display: block;
    }

    @media (max-width: 768px) {
        .image-text {
            grid-template-columns: 1fr;
        }
    }
</style>
