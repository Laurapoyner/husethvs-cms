
<script setup>
import StoreInfo from '~/components/shared/StoreInfo.vue'

    // Importerer de fælles butiksoplysninger
    import { store } from '~/data/store.js'
</script>

<template>
    <section class="contact-page">
        <h1>Kontakt HUSET</h1>
        <p>Har du spørgsmål? Du er altid velkommen til at kontakte os.</p>

        <!-- HUSET Men & Women -->
        <StoreInfo :name="store.name"
                   :address="store.address"
                   :phone="store.phone"
                   :email="store.email" />

        <!-- HUSET Outlet -->
        <StoreInfo :name="store.outlet.name"
                   :address="store.outlet.address"
                   :phone="store.outlet.phone"
                   :email="store.email" />

        <!-- Åbningstider tilføjes senere -->
    </section>
</template>

<style scoped>
    .contact-page {
        max-width: 900px;
        margin: 0 auto;
        padding: var(--spacing-large);
    }
</style>
