
<script setup>
import SectionRenderer from '~/components/sections/SectionRenderer.vue'

    // Midlertidige testdata til vores CMS
    const sections = [
        {
            id: 1,
            type: 'hero',
            title: 'HUSET Men & Women',
            text: 'Mode og inspiration i Hvide Sande',
            image: '/images/hero.png'
        },
        {
            id: 2,
            type: 'imageText',
            title: 'Velkommen til HUSET',
            text: 'Hos HUSET finder du mode til både mænd og kvinder.',
            image: '/images/hero.png',
            imagePosition: 'right'
        },
        {
            id: 3,
            type: 'text',
            title: 'Besøg os i Hvide Sande',
            text: 'Vi glæder os til at byde dig velkommen hos HUSET.'
        }
    ]</script>


<template>
    <!-- Sender sidens moduler til fælles renderer -->
    <SectionRenderer :sections="sections" />
</template>


