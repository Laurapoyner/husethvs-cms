<script setup>
    defineProps({
        title: {
            type: String,
            default: ''
        },
        text: {
            type: String,
            default: ''
        },
        headingLevel: {
            type: String,
            default: 'h2',
            validator: value =>
                ['h1', 'h2', 'h3'].includes(value)
        }
    })
</script>

<template>
    <section class="text-section">

        <component :is="headingLevel"
                   v-if="title"
                   class="section-heading">

            {{ title }}

        </component>

        <p>{{ text }}</p>

        <!-- CTA-KNAP -->
        <slot name="cta" />

    </section>
</template>

<style scoped>
    .text-section {
        max-width: 900px;
        margin: 0 auto;
        padding: var(--spacing-large);
        text-align: center;
    }

    .section-heading {
        font-size: 1.5em;
        font-weight: 700;
    }
</style>