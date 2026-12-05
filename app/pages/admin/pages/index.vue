
<script setup>
    import { computed, ref } from 'vue'
    import { useAdminPagesList } from '~/composables/useAdminPages.js'

    definePageMeta({
        layout: 'admin',
        middleware: 'admin'
    })

    const {
        pages,
        pending,
        error,
        refresh
    } = await useAdminPagesList()

    const duplicatingId = ref('')
    const deletingId = ref('')

    const actionError = ref('')
    const actionSuccess = ref('')

    // Publicerede sider
    const publishedPages = computed(() => {
        return (pages.value ?? []).filter(
            page => page.status === 'published'
        )
    })

    // Alle sider, som ikke er publiceret
    const unpublishedPages = computed(() => {
        return (pages.value ?? []).filter(
            page => page.status !== 'published'
        )
    })

    // Grupperne vises altid i denne rækkefølge
    const pageGroups = computed(() => [
        {
            key: 'published',
            title: 'Publiceret',
            description: 'Sider, der er synlige på hjemmesiden.',
            items: publishedPages.value
        },
        {
            key: 'unpublished',
            title: 'Ikke publiceret',
            description: 'Kladder og sider, der ikke er offentligt tilgængelige.',
            items: unpublishedPages.value
        }
    ])

    // Duplikér en eksisterende side
    async function duplicatePage(page) {
        if (duplicatingId.value || deletingId.value) {
            return
        }

        const confirmed = window.confirm(
            `Vil du oprette en kladdekopi af "${page.title}"?\n\n` +
            'Den originale side bliver ikke ændret.'
        )

        if (!confirmed) return

        actionError.value = ''
        actionSuccess.value = ''
        duplicatingId.value = String(page._id)

        try {
            const result = await $fetch(
                `/api/admin/pages/${page._id}/duplicate`,
                {
                    method: 'POST'
                }
            )

            // Åbn den nye kladde til redigering
            await navigateTo(`/admin/pages/${result.id}`)
        } catch (requestError) {
            actionError.value =
                requestError?.data?.statusMessage ||
                'Siden kunne ikke duplikeres.'
        } finally {
            duplicatingId.value = ''
        }
    }

    // Slet en side efter bekræftelse
    async function deletePage(page) {
        if (duplicatingId.value || deletingId.value) {
            return
        }

        // Forsiden er beskyttet mod sletning
        if (page.slug === 'forside') {
            return
        }

        const publishedWarning =
            page.status === 'published'
                ? '\n\nADVARSEL: Siden er publiceret og vil ' +
                'forsvinde fra hjemmesiden.'
                : ''

        const confirmed = window.confirm(
            `Vil du slette siden "${page.title}"?\n\n` +
            'Siden og dens indhold bliver slettet permanent.' +
            publishedWarning +
            '\n\nHandlingen kan ikke fortrydes.'
        )

        if (!confirmed) return

        actionError.value = ''
        actionSuccess.value = ''
        deletingId.value = String(page._id)

        try {
            await $fetch(
                `/api/admin/pages/${page._id}`,
                {
                    method: 'DELETE'
                }
            )

            // Opdater listen efter sletning
            await refresh()

            actionSuccess.value =
                `Siden "${page.title}" er slettet.`
        } catch (requestError) {
            actionError.value =
                requestError?.data?.statusMessage ||
                'Siden kunne ikke slettes.'
        } finally {
            deletingId.value = ''
        }
    }
</script>

<template>
    <section class="pages">

        <!-- OVERSKRIFT -->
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

        <!-- FÆLLES OMRÅDER -->
        <div class="global-section">
            <h2>Fælles områder</h2>

            <p class="section-description">
                Header og footer vises på alle sider.
                De kan redigeres, men ikke slettes.
            </p>

            <div class="global-list">

                <!-- HEADER -->
                <div class="global-item">
                    <div class="global-details">
                        <span class="global-icon">
                            <svg viewBox="0 0 24 24"
                                 fill="none"
                                 stroke="currentColor"
                                 stroke-width="1.8"
                                 aria-hidden="true">
                                <rect x="3"
                                      y="4"
                                      width="18"
                                      height="16"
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

                <!-- FOOTER -->
                <div class="global-item">
                    <div class="global-details">
                        <span class="global-icon">
                            <svg viewBox="0 0 24 24"
                                 fill="none"
                                 stroke="currentColor"
                                 stroke-width="1.8"
                                 aria-hidden="true">
                                <rect x="3"
                                      y="4"
                                      width="18"
                                      height="16"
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

        <!-- BESKEDER -->
        <MoleculesAlertMessage v-if="actionError"
                               variant="error">
            {{ actionError }}
        </MoleculesAlertMessage>

        <MoleculesAlertMessage v-if="actionSuccess"
                               variant="success">
            {{ actionSuccess }}
        </MoleculesAlertMessage>

        <!-- DINE SIDER -->
        <div class="content-section">
            <h2>Dine sider</h2>

            <p v-if="pending">
                Henter sider...
            </p>

            <MoleculesAlertMessage v-else-if="error"
                                   variant="error">
                Der opstod en fejl ved hentning af sider.
            </MoleculesAlertMessage>

            <div v-else-if="pages.length === 0"
                 class="empty-state">
                <p>
                    Der er endnu ikke oprettet nogen sider.
                </p>

                <NuxtLink to="/admin/pages/create">
                    Opret din første side
                </NuxtLink>
            </div>

            <!-- OPDELING: PUBLICERET / IKKE PUBLICERET -->
            <div v-else class="page-groups">

                <section v-for="group in pageGroups"
                         :key="group.key"
                         class="page-group">
                    <!-- GRUPPENS OVERSKRIFT -->
                    <header class="group-header">
                        <div class="group-heading">
                            <h3>{{ group.title }}</h3>

                            <span class="group-count">
                                {{ group.items.length }}
                            </span>
                        </div>

                        <p>{{ group.description }}</p>
                    </header>

                    <!-- TOM GRUPPE -->
                    <div v-if="group.items.length === 0"
                         class="group-empty">
                        <p v-if="group.key === 'published'">
                            Ingen publicerede sider endnu.
                        </p>

                        <p v-else>
                            Ingen kladder eller ikke-publicerede sider.
                        </p>
                    </div>

                    <!-- SIDER I GRUPPEN -->
                    <ul v-else class="pages-list">
                        <li v-for="page in group.items"
                            :key="page._id"
                            class="page-item">
                            <!-- SIDEOPLYSNINGER -->
                            <div class="page-details">
                                <strong>
                                    {{ page.title }}
                                </strong>

                                <span class="page-meta">
                                    {{
                                        page.slug === 'forside'
                                            ? '/'
                                            : `/${page.slug}`
                                    }}
                                </span>

                                <span class="status-text"
                                      :class="{
                                        'status-text--published':
                                            group.key === 'published'
                                    }">
                                    {{
                                        group.key === 'published'
                                            ? 'Publiceret'
                                            : 'Kladde'
                                    }}
                                </span>
                            </div>

                            <!-- HANDLINGER -->
                            <div class="page-actions">

                                <!-- SEO -->
                                <NuxtLink :to="`/admin/pages/${page._id}/seo`"
                                          class="action-link">
                                    SEO
                                </NuxtLink>

                                <!-- DUPLIKÉR -->
                                <button type="button"
                                        class="action-link action-button"
                                        :disabled="Boolean(duplicatingId || deletingId)"
                                        @click="duplicatePage(page)">
                                    <span v-if="duplicatingId === String(page._id)">
                                        Kopierer...
                                    </span>

                                    <span v-else>
                                        Duplikér
                                    </span>
                                </button>

                                <!-- REDIGER -->
                                <NuxtLink :to="`/admin/pages/${page._id}`"
                                          class="action-link">
                                    Rediger
                                </NuxtLink>

                                <!-- SLET -->
                                <button v-if="page.slug !== 'forside'"
                                        type="button"
                                        class="action-link action-button delete-button"
                                        :disabled="Boolean(duplicatingId || deletingId)"
                                        @click="deletePage(page)">
                                    <span v-if="deletingId === String(page._id)">
                                        Sletter...
                                    </span>

                                    <span v-else>
                                        Slet
                                    </span>
                                </button>
                            </div>
                        </li>
                    </ul>
                </section>
            </div>
        </div>
    </section>
</template>

<style scoped>
    .pages {
        width: 100%;
        max-width: 1000px;
        margin: 0 auto;
    }

    /* OVERSKRIFT */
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

    /* FÆLLES OMRÅDER */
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

    /* KNAPPER */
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

    .action-button {
        font: inherit;
        font-weight: 600;
        cursor: pointer;
    }

        .action-button:disabled {
            opacity: .5;
            cursor: not-allowed;
        }

    .delete-button {
        border-color: #efc9c9;
        background: #fff7f7;
        color: #b42318;
    }

        .delete-button:hover {
            background: #feecec;
        }

    .create-link:hover,
    .action-link:hover {
        opacity: .8;
    }

    /* GRUPPERING AF SIDER */
    .page-groups {
        display: flex;
        flex-direction: column;
        gap: 32px;
        margin-top: 20px;
    }

    .page-group {
        min-width: 0;
    }

    .group-header {
        margin-bottom: 12px;
    }

    .group-heading {
        display: flex;
        align-items: center;
        gap: 10px;
    }

        .group-heading h3 {
            margin: 0;
            font-size: 17px;
        }

    .group-count {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 27px;
        height: 27px;
        padding: 0 8px;
        border-radius: 20px;
        background: #eeece7;
        color: #333;
        font-size: 12px;
        font-weight: 600;
        box-sizing: border-box;
    }

    .group-header p {
        margin: 6px 0 0;
        color: var(--ui-muted, #72706a);
        font-size: 13px;
    }

    .group-empty {
        padding: 18px;
        border: 1px dashed var(--ui-border, #dedbd3);
        border-radius: 12px;
        color: var(--ui-muted, #72706a);
        font-size: 13px;
    }

        .group-empty p {
            margin: 0;
        }

    /* SIDER */
    .pages-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 0;
        margin: 0;
        list-style: none;
    }

    .page-item {
        min-width: 0;
    }

    .status-text {
        color: #956000;
        font-size: 12px;
        font-weight: 600;
    }

    .status-text--published {
        color: #187347;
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
