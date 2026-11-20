

<script setup>
    // Importerer de fælles butiksoplysninger
    import { store } from '~/data/store.js'
</script>



<template>
    <section class="contact-page">
        <h1>Kontakt HUSET</h1>
        <p>Har du spørgsmål? Du er altid velkommen til at kontakte os.</p>

        <StoreInfo :address="store.address"
                   :phone="store.phone"
                   :email="store.email" />

        <OpeningHours :hours="store.openingHours" />

    </section>
</template>

<style scoped>
    .contact-page {
        max-width: 900px;
        margin: 0 auto;
        padding: var(--spacing-large);
    }
</style>
