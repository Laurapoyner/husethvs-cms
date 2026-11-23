
<script setup>// Bruger admin-layoutet og beskytter siden
definePageMeta({
  layout: 'admin',
  middleware: 'admin'
})

// Henter sider fra vores beskyttede API
const { data: pages, pending, error } = await useFetch('/api/admin/pages', {
  default: () => []
})</script>

<template>
    <section class="pages">
        <h1>Administrer sider</h1>

        <p v-if="pending">Henter sider...</p>

        <p v-else-if="error">
            Der opstod en fejl ved hentning af sider.
        </p>

        <p v-else-if="pages.length === 0">
            Der er endnu ikke oprettet nogen sider.
        </p>

        <ul v-else>
            <!-- Viser siderne fra databasen -->
            <li v-for="page in pages" :key="page._id">
                {{ page.title }}
            </li>
        </ul>
    </section>
</template>

<style scoped>
    .pages {
        max-width: 1000px;
        margin: 0 auto;
    }
</style>
