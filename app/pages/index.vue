
<script setup>
    import SectionRenderer from '~/components/sections/SectionRenderer.vue'
    import { usePageSeo } from '~/composables/usePageSeo.js'

    const {
        data: page,
        error
    } = await useFetch('/api/pages/forside', {
        default: () => null
    })

    // Tilføjer sidens SEO-metadata.
    usePageSeo(page)
</script>

<template>
    <SectionRenderer v-if="page"
                     :sections="page.sections" />

    <section v-else
             class="home-placeholder">
        <h1>Velkommen</h1>

        <p>
            Forsiden er endnu ikke publiceret.
        </p>

        <p v-if="error" class="notice">
            Indholdet kunne ikke hentes.
        </p>
    </section>
</template>

<style scoped>
    .home-placeholder {
        max-width: 900px;
        margin: 0 auto;
        padding: 48px 24px;
    }

    .notice {
        color: #72706a;
    }
</style>
