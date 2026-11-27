
<script setup>
    import { useAdminPagesList } from '~/composables/useAdminPages.js'

    definePageMeta({
        layout: 'admin',
        middleware: 'admin'
    })

    // Henter siderne via vores fælles composable
    const {
        pages,
        pending,
        error
    } = await useAdminPagesList()
</script>

<template>
    <section class="pages">
        <header class="pages-header">
            <div>
                <h1>Administrer sider</h1>
                <p>Se og rediger de sider, der er oprettet i CMS'et.</p>
            </div>

            <NuxtLink to="/admin/pages/create"
                      class="create-link">
                + Opret ny side
            </NuxtLink>
        </header>

        <p v-if="pending">Henter sider...</p>

        <MoleculesAlertMessage v-else-if="error"
                               variant="error">
            Der opstod en fejl ved hentning af sider.
        </MoleculesAlertMessage>

        <div v-else-if="pages.length === 0"
             class="empty-state">
            <p>Der er endnu ikke oprettet nogen sider.</p>

            <NuxtLink to="/admin/pages/create">
                Opret din første side
            </NuxtLink>
        </div>

        <ul v-else class="pages-list">
            <li v-for="page in pages"
                :key="page._id"
                class="page-item">
                <div class="page-details">
                    <strong>{{ page.title }}</strong>

                    <span class="page-meta">
                        /{{ page.slug }}
                    </span>

                    <span class="page-meta">
                        Status:
                        {{
 page.status === 'published'
                            ? 'Publiceret'
                            : 'Kladde'
                        }}
                    </span>
                </div>

                <NuxtLink :to="`/admin/pages/${page._id}`"
                          class="edit-link">
                    Rediger
                </NuxtLink>
            </li>
        </ul>
    </section>
</template>

<style scoped>
    .pages {
        width: 100%;
        max-width: 1000px;
        margin: 0 auto;
    }

    .pages-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-wrap: wrap;
        gap: var(--ui-space-md);
        margin-bottom: var(--ui-space-lg);
    }

        .pages-header h1 {
            margin-bottom: var(--ui-space-sm);
        }

        .pages-header p,
        .page-meta {
            color: var(--ui-muted);
        }

    .create-link,
    .edit-link {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 12px 18px;
        border-radius: var(--ui-radius-sm);
        font-weight: 500;
        text-decoration: none;
    }

    .create-link {
        background: var(--color-primary);
        color: white;
    }

    .edit-link {
        border: 1px solid var(--ui-border);
        color: var(--ui-text);
    }

        .create-link:hover,
        .edit-link:hover {
            opacity: 0.85;
        }

    .pages-list {
        list-style: none;
        padding: 0;
        margin: 0;
        display: flex;
        flex-direction: column;
        gap: var(--ui-space-sm);
    }

    .page-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: var(--ui-space-md);
        padding: var(--ui-space-md);
        background: var(--ui-surface);
        border: 1px solid var(--ui-border);
        border-radius: var(--ui-radius-md);
    }

    .page-details {
        display: flex;
        flex-direction: column;
        gap: var(--ui-space-xs);
        overflow-wrap: anywhere;
    }

    .empty-state {
        padding: var(--ui-space-lg);
        border: 1px solid var(--ui-border);
        border-radius: var(--ui-radius-md);
        background: var(--ui-surface);
    }
</style>
