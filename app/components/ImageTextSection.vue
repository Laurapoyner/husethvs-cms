
<script setup>
    // Indholdet modtages fra den overordnede side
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
        },
        imagePosition: {
            type: String,
            default: 'left',
            validator: (value) => ['left', 'right'].includes(value)
        }

    })</script>

<template>
    <section class="image-text"
             :class="{ 'image-right': imagePosition === 'right' }">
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

    /* Billedet flyttes til højre på større skærme */
    @media (min-width: 769px) {
        .image-right .image-container {
            order: 2;
        }
    }

    /* På mobil placeres indholdet under hinanden */
    @media (max-width: 768px) {
        .image-text {
            grid-template-columns: 1fr;
        }
    }
</style>


