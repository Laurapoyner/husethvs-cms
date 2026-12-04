
<script setup>// Indsæt ikke virksomhedsdata i administrationen.
const route = useRoute()

const isPublicPage = computed(
    () => !route.path.startsWith('/admin')
)

// Hent strukturerede data fra den offentlige API.
const { data: schema } = await useFetch(
    '/api/structured-data',
    {
        default: () => null
    }
)

// JSON-LD placeres i dokumentets head.
// Escape < for at undgå HTML-injektion i script-elementet.
useHead(() => {
    if (!isPublicPage.value || !schema.value) {
        return {
            script: []
        }
    }

    return {
        script: [
            {
                key: 'business-jsonld',
                type: 'application/ld+json',
                innerHTML: JSON.stringify(schema.value)
                    .replace(/</g, '\\u003c')
            }
        ]
    }
})</script>

<template>
    <!-- Komponent uden visuelt indhold -->
</template>
