
<script setup>
    import { computed } from 'vue'
    import SectionRenderer from '~/components/sections/SectionRenderer.vue'
    import { usePageSeo } from '~/composables/usePageSeo.js'

    const route = useRoute()

    const slug = computed(() =>
        String(route.params.slug ?? '')
    )

    // Forsiden må kun have én offentlig adresse.
    if (slug.value === 'forside') {
        await navigateTo('/', { redirectCode: 301 })
    }

    const {
        data: page,
        error
    } = await useFetch(
        () => `/api/pages/${encodeURIComponent(slug.value)}`
    )

    // Ukendte sider og kladder giver 404.
    if (error.value || !page.value) {
        throw createError({
            statusCode: 404,
            statusMessage: 'Siden findes ikke',
            fatal: true
        })
    }

    // Samme SEO-system som forsiden.
    usePageSeo(page)
</script>

<template>
    <SectionRenderer v-if="page"
                     :sections="page.sections" />
</template>
