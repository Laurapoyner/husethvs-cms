
<script setup>
    import { useAdminPagesList } from '~/composables/useAdminPages.js'

    definePageMeta({
        layout: 'admin',
        middleware: 'admin'
    })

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
                <p>
                    Opret, rediger og optimér siderne i CMS'et.
                </p>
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
                        {{
                            page.slug === 'forside'
                                ? '/'
                                : `/${page.slug}`
                        }}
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

                <div class="page-actions">
                    <NuxtLink :to="`/admin/pages/${page._id}/seo`"
                              class="action-link">
                        SEO
                    </NuxtLink>

                    <NuxtLink :to="`/admin/pages/${page._id}`"
                              class="action-link">
                        Rediger
                    </NuxtLink>
                </div>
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
        gap: 16px;
        margin-bottom: 24px;
    }

        .pages-header h1 {
            margin-bottom: 8px;
        }

        .pages-header p,
        .page-meta {
            color: var(--ui-muted, #72706a);
        }

    .create-link,
    .action-link {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-height: 44px;
        padding: 10px 16px;
        border-radius: 12px;
        font-weight: 600;
        text-decoration: none;
        box-sizing: border-box;
    }

    .create-link {
        background: #242321;
        color: white;
    }

    .action-link {
        border: 1px solid var(--ui-border, #dedbd3);
        background: white;
        color: var(--ui-text, #191919);
    }

        .create-link:hover,
        .action-link:hover {
            opacity: .8;
        }

    .pages-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 0;
        margin: 0;
        list-style: none;
    }

    .page-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 16px;
        padding: 16px;
        background: var(--ui-surface, white);
        border: 1px solid var(--ui-border, #dedbd3);
        border-radius: 18px;
    }

    .page-details {
        display: flex;
        flex-direction: column;
        gap: 5px;
        overflow-wrap: anywhere;
    }

    .page-actions {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
    }

    .empty-state {
        padding: 24px;
        background: white;
        border: 1px solid var(--ui-border, #dedbd3);
        border-radius: 18px;
    }
</style>
