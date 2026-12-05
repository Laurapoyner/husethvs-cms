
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
                <p>Opret, rediger og optimér siderne i CMS'et.</p>
            </div>

            <NuxtLink to="/admin/pages/create"
                      class="create-link">
                + Opret ny side
            </NuxtLink>
        </header>

        <!-- GLOBALE OMRÅDER -->
        <div class="global-section">
            <h2>Fælles områder</h2>

            <p class="section-description">
                Header og footer vises på alle sider.
                De kan redigeres, men ikke slettes.
            </p>

            <div class="global-list">
                <div class="global-item">
                    <div class="global-details">
                        <span class="global-icon">
                            <svg viewBox="0 0 24 24"
                                 fill="none"
                                 stroke="currentColor"
                                 stroke-width="1.8"
                                 aria-hidden="true">
                                <rect x="3" y="4"
                                      width="18" height="16"
                                      rx="2" />
                                <path d="M3 9h18" />
                            </svg>
                        </span>

                        <div class="global-text">
                            <strong>Header</strong>
                            <span class="page-meta">
                                Logo, navigation og udseende
                            </span>
                            <span class="global-label">
                                Global – alle sider
                            </span>
                        </div>
                    </div>

                    <NuxtLink to="/admin/settings#header"
                              class="action-link">
                        Rediger
                    </NuxtLink>
                </div>

                <div class="global-item">
                    <div class="global-details">
                        <span class="global-icon">
                            <svg viewBox="0 0 24 24"
                                 fill="none"
                                 stroke="currentColor"
                                 stroke-width="1.8"
                                 aria-hidden="true">
                                <rect x="3" y="4"
                                      width="18" height="16"
                                      rx="2" />
                                <path d="M3 15h18" />
                            </svg>
                        </span>

                        <div class="global-text">
                            <strong>Footer</strong>
                            <span class="page-meta">
                                Kontaktoplysninger og sociale medier
                            </span>
                            <span class="global-label">
                                Global – alle sider
                            </span>
                        </div>
                    </div>

                    <NuxtLink to="/admin/settings#footer"
                              class="action-link">
                        Rediger
                    </NuxtLink>
                </div>
            </div>
        </div>

        <!-- ALMINDELIGE SIDER -->
        <div class="content-section">
            <h2>Dine sider</h2>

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
        </div>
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
        .page-meta,
        .section-description {
            color: var(--ui-muted, #72706a);
        }

    .global-section {
        margin-bottom: 36px;
    }

        .global-section h2,
        .content-section h2 {
            font-size: 21px;
            margin: 0 0 8px;
        }

    .section-description {
        font-size: 14px;
        margin-bottom: 16px;
    }

    .global-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
    }

    .global-item,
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

    .global-details {
        display: flex;
        align-items: center;
        gap: 14px;
        min-width: 0;
    }

    .global-icon {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        width: 46px;
        height: 46px;
        background: #f5f4f1;
        border: 1px solid var(--ui-border, #dedbd3);
        border-radius: 12px;
    }

        .global-icon svg {
            width: 25px;
            height: 25px;
        }

    .global-text,
    .page-details {
        display: flex;
        flex-direction: column;
        gap: 5px;
        min-width: 0;
        overflow-wrap: anywhere;
    }

    .global-label {
        font-size: 12px;
        color: #64748b;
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
        margin: 16px 0 0;
        list-style: none;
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

    @media (max-width: 600px) {
        .global-item,
        .page-item {
            align-items: stretch;
        }

            .global-item .action-link {
                margin-left: auto;
            }
    }
</style>
