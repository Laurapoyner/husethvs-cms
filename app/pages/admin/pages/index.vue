
<script setup>
    // Bruger admin-layoutet og beskytter siden
    definePageMeta({
        layout: 'admin',
        middleware: 'admin'
    })

    // Henter sider fra vores beskyttede API
    const { data: pages, pending, error } = await useFetch(
        '/api/admin/pages',
        {
            default: () => []
        }
    )
</script>

<template>
    <section class="pages">

        <div class="pages-header">
            <h1>Administrer sider</h1>

            <!-- Link til oprettelse af nye sider -->
            <NuxtLink to="/admin/pages/create" class="create-button">
                Opret ny side
            </NuxtLink>
        </div>

        <p v-if="pending">Henter sider...</p>

        <p v-else-if="error" role="alert">
            Der opstod en fejl ved hentning af sider.
        </p>

        <p v-else-if="pages.length === 0">
            Der er endnu ikke oprettet nogen sider.
        </p>

        <ul v-else class="pages-list">
            <!-- Viser siderne fra MongoDB -->
            <li v-for="page in pages" :key="page._id">
                <NuxtLink :to="`/admin/pages/${page._id}`">
                    {{ page.title }}
                </NuxtLink>
            </li>
        </ul>

    </section>
</template>

<style scoped>
    .pages {
        max-width: 1000px;
        margin: 0 auto;
    }

    .pages-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-wrap: wrap;
        gap: var(--spacing-medium);
        margin-bottom: var(--spacing-large);
    }

        .pages-header h1 {
            margin: 0;
        }

    .create-button {
        display: inline-block;
        padding: 12px 20px;
        background: var(--color-primary);
        color: white;
        text-decoration: none;
    }

        .create-button:hover {
            opacity: 0.85;
        }

    .pages-list {
        padding-left: var(--spacing-large);
    }

        .pages-list li {
            margin-bottom: var(--spacing-medium);
        }
</style>
