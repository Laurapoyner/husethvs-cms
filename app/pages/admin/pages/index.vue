
<script setup>
    import { computed, nextTick, ref } from 'vue'
    import { useAdminPagesList } from '~/composables/useAdminPages.js'

    definePageMeta({
        layout: 'admin',
        middleware: 'admin'
    })

    const route = useRoute()

    const {
        pages,
        pending,
        error,
        refresh
    } = await useAdminPagesList()

    const {
        data: imageLibrary,
        pending: imagesPending,
        error: imagesError
    } = await useFetch('/api/admin/images', {
        query: { view: 'library', page: 1, limit: 1 }
    })

    const imageCount = computed(() =>
        Number.isInteger(imageLibrary.value?.total)
            ? imageLibrary.value.total
            : null
    )

    const search = ref('')
    const statusFilter = ref(
        route.query.seo === 'missing'
            ? 'missing-seo'
            : 'all'
    )

    const pageListSection = ref(null)
    const duplicatingId = ref('')
    const deletingId = ref('')
    const actionError = ref('')
    const actionSuccess = ref('')

    const allPages = computed(() =>
        Array.isArray(pages.value) ? pages.value : []
    )

    const publishedPages = computed(() =>
        allPages.value.filter(
            page => page.status === 'published'
        )
    )

    const draftPages = computed(() =>
        allPages.value.filter(
            page => page.status !== 'published'
        )
    )

    // Kontrollerer felterne fra SEO-editoren.
    function missingSeoFields(page) {
        const missing = []

        if (
            typeof page.seo?.title !== 'string' ||
            !page.seo.title.trim()
        ) {
            missing.push('SEO-titel')
        }

        if (
            typeof page.seo?.description !== 'string' ||
            !page.seo.description.trim()
        ) {
            missing.push('Meta description')
        }

        return missing
    }

    // Kun publicerede sider tælles i statistikkortet.
    const publishedMissingSeoCount = computed(() =>
        publishedPages.value.filter(
            page => missingSeoFields(page).length > 0
        ).length
    )

    // Viser alle sider med SEO-mangler.
    async function showMissingSeo() {
        search.value = ''
        statusFilter.value = 'missing-seo'

        await nextTick()

        pageListSection.value?.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
        })
    }

    const filteredPages = computed(() => {
        const query = search.value
            .trim()
            .toLocaleLowerCase('da-DK')

        return allPages.value.filter(page => {
            const text =
                `${page.title ?? ''} ${page.slug ?? ''}`
                    .toLocaleLowerCase('da-DK')

            if (query && !text.includes(query)) {
                return false
            }

            if (statusFilter.value === 'published') {
                return page.status === 'published'
            }

            if (statusFilter.value === 'draft') {
                return page.status !== 'published'
            }

            if (statusFilter.value === 'missing-seo') {
                return missingSeoFields(page).length > 0
            }

            return true
        })
    })

    const groups = computed(() => {
        const result = [
            {
                id: 'published',
                title: 'Publicerede sider',
                description:
                    'Sider, der er synlige på hjemmesiden.',
                items: filteredPages.value.filter(
                    page => page.status === 'published'
                )
            },
            {
                id: 'draft',
                title: 'Ikke publicerede sider',
                description:
                    'Kladder og sider, der ikke er offentligt tilgængelige.',
                items: filteredPages.value.filter(
                    page => page.status !== 'published'
                )
            }
        ]

        if (statusFilter.value === 'published') {
            return result.filter(
                group => group.id === 'published'
            )
        }

        if (statusFilter.value === 'draft') {
            return result.filter(
                group => group.id === 'draft'
            )
        }

        return result
    })

    function pagePath(page) {
        return page.slug === 'forside'
            ? '/'
            : `/${page.slug}`
    }

    function pageThumbnail(page) {
        for (const section of page.sections ?? []) {
            if (
                typeof section.image === 'string' &&
                section.image.trim()
            ) {
                return section.image
            }

            const galleryImage = section.images?.find?.(
                image =>
                    typeof image?.url === 'string' &&
                    image.url.trim()
            )

            if (galleryImage) {
                return galleryImage.url
            }
        }

        return ''
    }

    async function duplicatePage(page) {
        if (duplicatingId.value || deletingId.value) return

        if (!window.confirm(
            `Vil du oprette en kladdekopi af "${page.title}"?\n\n` +
            'Den originale side bliver ikke ændret.'
        )) return

        actionError.value = ''
        actionSuccess.value = ''
        duplicatingId.value = String(page._id)

        try {
            const result = await $fetch(
                `/api/admin/pages/${page._id}/duplicate`,
                { method: 'POST' }
            )

            await navigateTo(`/admin/pages/${result.id}`)
        } catch (requestError) {
            actionError.value =
                requestError?.data?.statusMessage ||
                'Siden kunne ikke duplikeres.'
        } finally {
            duplicatingId.value = ''
        }
    }

    async function deletePage(page) {
        if (
            duplicatingId.value ||
            deletingId.value ||
            page.slug === 'forside'
        ) return

        const warning = page.status === 'published'
            ? '\n\nADVARSEL: Siden er publiceret og vil forsvinde fra hjemmesiden.'
            : ''

        if (!window.confirm(
            `Vil du slette siden "${page.title}" permanent?` +
            warning +
            '\n\nHandlingen kan ikke fortrydes.'
        )) return

        actionError.value = ''
        actionSuccess.value = ''
        deletingId.value = String(page._id)

        try {
            await $fetch(
                `/api/admin/pages/${page._id}`,
                { method: 'DELETE' }
            )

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
    <section class="pages-dashboard">

        <!-- SIDENS OVERSKRIFT -->
        <MoleculesAdminPageHeader title="Administrer sider"
                                  description="Opret, rediger og optimér siderne i CMS'et.">

            <template #actions>

                <NuxtLink to="/admin/pages/create"
                          class="dashboard-link dashboard-link--primary create-page-link">

                    ＋ Opret ny side

                </NuxtLink>

            </template>

        </MoleculesAdminPageHeader>

        <!-- STATISTIK -->
        <OrganismsAdminPagesPageOverviewStats class="page-stats"
                                              :published="publishedPages.length"
                                              :drafts="draftPages.length"
                                              :missing-seo="publishedMissingSeoCount"
                                              :images="
                imagesPending ||
                imagesError ||
                imageCount === null
                    ? '—'
                    : imageCount
            "
                                              :loading="pending || Boolean(error)"
                                              @show-missing-seo="showMissingSeo" />

        <!-- FÆLLES OMRÅDER -->
        <section class="global-section"
                 aria-labelledby="global-title">

            <div class="section-title">

                <h2 id="global-title">Fælles områder</h2>

                <p>
                    Header og footer vises på alle sider
                    og kan ikke slettes.
                </p>

            </div>

            <div class="global-grid">

                <!-- HEADER -->
                <MoleculesAdminCard class="global-panel"
                                    compact>

                    <div class="global-card">

                        <span class="global-icon"
                              aria-hidden="true">

                            <svg viewBox="0 0 24 24"
                                 fill="none"
                                 stroke="currentColor"
                                 stroke-width="1.8">

                                <rect x="3"
                                      y="4"
                                      width="18"
                                      height="16"
                                      rx="2" />

                                <path d="M3 9h18" />

                            </svg>

                        </span>

                        <div class="global-copy">

                            <h3>Header</h3>

                            <p>
                                Logo, navigation og udseende
                            </p>

                        </div>

                        <NuxtLink to="/admin/settings#header"
                                  class="dashboard-link dashboard-link--secondary small-button">

                            Rediger

                        </NuxtLink>

                    </div>

                </MoleculesAdminCard>

                <!-- FOOTER -->
                <MoleculesAdminCard class="global-panel"
                                    compact>

                    <div class="global-card">

                        <span class="global-icon"
                              aria-hidden="true">

                            <svg viewBox="0 0 24 24"
                                 fill="none"
                                 stroke="currentColor"
                                 stroke-width="1.8">

                                <rect x="3"
                                      y="4"
                                      width="18"
                                      height="16"
                                      rx="2" />

                                <path d="M3 15h18" />

                            </svg>

                        </span>

                        <div class="global-copy">

                            <h3>Footer</h3>

                            <p>
                                Kontaktoplysninger og sociale medier
                            </p>

                        </div>

                        <NuxtLink to="/admin/settings#footer"
                                  class="dashboard-link dashboard-link--secondary small-button">

                            Rediger

                        </NuxtLink>

                    </div>

                </MoleculesAdminCard>

                <!-- MENUBAR -->
                <MoleculesAdminCard class="global-panel"
                                    compact>
                    <div class="global-card">

                        <span class="global-icon"
                              aria-hidden="true">
                            <svg viewBox="0 0 24 24"
                                 fill="none"
                                 stroke="currentColor"
                                 stroke-width="1.8"
                                 stroke-linecap="round">
                                <path d="M4 6h16M4 12h16M4 18h16" />
                            </svg>
                        </span>

                        <div class="global-copy">

                            <h3>Menubar</h3>

                            <p>
                                Menupunkter og rækkefølge
                            </p>

                        </div>

                        <NuxtLink to="/admin/pages/navigation"
                                  class="dashboard-link dashboard-link--secondary small-button">
                            Rediger
                        </NuxtLink>

                    </div>

                </MoleculesAdminCard>

            </div>

        </section>

        <!-- SIDEOVERSIGT -->
        <section id="dine-sider"
                 ref="pageListSection"
                 class="page-content">

            <div class="list-heading">

                <h2>Dine sider</h2>

                <span class="count">
                    {{ allPages.length }}
                </span>

            </div>

            <MoleculesAlertMessage v-if="actionError"
                                   variant="error">

                {{ actionError }}

            </MoleculesAlertMessage>

            <MoleculesAlertMessage v-if="actionSuccess"
                                   variant="success">

                {{ actionSuccess }}

            </MoleculesAlertMessage>

            <!-- SØGNING OG FILTRERING -->
            <OrganismsAdminPagesPageListToolbar v-model:search="search"
                                                v-model:status="statusFilter"
                                                class="toolbar" />

            <p v-if="pending" class="loading">
                Henter sider...
            </p>

            <MoleculesAlertMessage v-else-if="error"
                                   variant="error">

                Siderne kunne ikke hentes.

            </MoleculesAlertMessage>

            <!-- INGEN SIDER -->
            <MoleculesAdminCard v-else-if="allPages.length === 0">

                <MoleculesAdminEmptyState title="Ingen sider endnu"
                                          description="Opret din første side i CMS'et.">

                    <template #actions>

                        <NuxtLink to="/admin/pages/create"
                                  class="dashboard-link dashboard-link--primary">

                            Opret din første side

                        </NuxtLink>

                    </template>

                </MoleculesAdminEmptyState>

            </MoleculesAdminCard>

            <!-- PUBLICEREDE SIDER OG KLADDER -->
            <div v-else class="groups">

                <MoleculesAdminCard v-for="group in groups"
                                    :key="group.id"
                                    class="page-group"
                                    compact>

                    <template #header>

                        <div class="group-heading">

                            <span class="group-icon"
                                  :class="`group-icon--${group.id}`"
                                  aria-hidden="true">

                                <svg v-if="group.id === 'published'"
                                     viewBox="0 0 24 24"
                                     fill="none"
                                     stroke="currentColor"
                                     stroke-width="1.8">

                                    <circle cx="12" cy="12" r="9" />
                                    <path d="M3 12h18" />
                                    <path d="M12 3a15 15 0 0 1 0 18" />
                                    <path d="M12 3a15 15 0 0 0 0 18" />

                                </svg>

                                <svg v-else
                                     viewBox="0 0 24 24"
                                     fill="none"
                                     stroke="currentColor"
                                     stroke-width="1.8">

                                    <path d="m4 20 4-.8L20 7a2 2 0 0 0-3-3L5 16l-1 4Z" />

                                </svg>

                            </span>

                            <div>

                                <h3>

                                    {{ group.title }}

                                    <span class="count">
                                        {{ group.items.length }}
                                    </span>

                                </h3>

                                <p>
                                    {{ group.description }}
                                </p>

                            </div>

                        </div>

                    </template>

                    <!-- TOM GRUPPE -->
                    <MoleculesAdminEmptyState v-if="group.items.length === 0"
                                              title="Ingen sider"
                                              :description="
                            statusFilter === 'missing-seo'
                                ? 'Ingen sider med SEO-mangler i denne gruppe.'
                                : search.trim()
                                    ? 'Ingen sider matcher søgningen.'
                                    : 'Ingen sider i denne gruppe.'
                        " />

                    <!-- SIDELISTE -->
                    <div v-else class="table-wrap">

                        <div class="table-header"
                             aria-hidden="true">

                            <span>Titel og SEO</span>
                            <span>URL</span>
                            <span>Status</span>
                            <span>Handlinger</span>

                        </div>

                        <ul class="page-list">

                            <li v-for="page in group.items"
                                :key="page._id"
                                class="page-row">

                                <!-- TITEL OG SEO -->
                                <div class="page-name">

                                    <img v-if="pageThumbnail(page)"
                                         :src="pageThumbnail(page)"
                                         alt=""
                                         loading="lazy"
                                         class="thumbnail" />

                                    <span v-else
                                          class="thumbnail thumbnail--placeholder"
                                          aria-hidden="true">

                                        <svg viewBox="0 0 24 24"
                                             fill="none"
                                             stroke="currentColor"
                                             stroke-width="1.6">

                                            <path d="M6 3h8l5 5v13H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
                                            <path d="M14 3v6h5" />

                                        </svg>

                                    </span>

                                    <div class="page-name-copy">

                                        <strong>
                                            {{ page.title }}
                                        </strong>

                                        <span v-if="missingSeoFields(page).length"
                                              class="seo-missing"
                                              :class="{
                                                'seo-missing--draft':
                                                    group.id === 'draft'
                                            }">

                                            Mangler:
                                            {{
                                                missingSeoFields(page).join(
                                                    ' og '
                                                )
                                            }}

                                        </span>

                                        <span v-else
                                              class="seo-complete">

                                            ✓ SEO-felter udfyldt

                                        </span>

                                    </div>

                                </div>

                                <!-- URL -->
                                <span class="page-url">
                                    {{ pagePath(page) }}
                                </span>

                                <!-- STATUS -->
                                <div class="status-cell">

                                    <MoleculesStatusBadge :variant="
                                            group.id === 'published'
                                                ? 'success'
                                                : 'warning'
                                        "
                                                          :label="
                                            group.id === 'published'
                                                ? 'Publiceret'
                                                : 'Kladde'
                                        " />

                                </div>

                                <!-- HANDLINGER -->
                                <div class="page-actions">

                                    <NuxtLink v-if="page.status === 'published'"
                                              :to="pagePath(page)"
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              class="dashboard-link dashboard-link--secondary small-button"
                                              title="Se offentlig side"
                                              :aria-label="`Se ${page.title} på hjemmesiden`">

                                        <svg width="16"
                                             height="16"
                                             viewBox="0 0 24 24"
                                             fill="none"
                                             stroke="currentColor"
                                             stroke-width="1.8"
                                             aria-hidden="true">

                                            <circle cx="12" cy="12" r="9" />
                                            <path d="M3 12h18" />
                                            <path d="M12 3a15 15 0 0 1 0 18" />
                                            <path d="M12 3a15 15 0 0 0 0 18" />

                                        </svg>

                                    </NuxtLink>

                                    <NuxtLink :to="`/admin/pages/${page._id}/seo`"
                                              class="dashboard-link dashboard-link--secondary small-button">

                                        SEO

                                    </NuxtLink>

                                    <AtomsBaseButton type="button"
                                                     variant="secondary"
                                                     class="small-button"
                                                     :disabled="Boolean(duplicatingId || deletingId)"
                                                     @click="duplicatePage(page)">

                                        {{
                                            duplicatingId === String(page._id)
                                                ? 'Kopierer...'
                                                : 'Duplikér'
                                        }}

                                    </AtomsBaseButton>

                                    <NuxtLink :to="`/admin/pages/${page._id}`"
                                              class="dashboard-link dashboard-link--secondary small-button">

                                        Rediger

                                    </NuxtLink>

                                    <AtomsBaseButton v-if="page.slug !== 'forside'"
                                                     type="button"
                                                     variant="danger"
                                                     class="small-button small-button--danger"
                                                     :disabled="Boolean(duplicatingId || deletingId)"
                                                     @click="deletePage(page)">

                                        {{
                                            deletingId === String(page._id)
                                                ? 'Sletter...'
                                                : 'Slet'
                                        }}

                                    </AtomsBaseButton>

                                </div>

                            </li>

                        </ul>

                    </div>

                </MoleculesAdminCard>

            </div>

        </section>

    </section>
</template>

<style scoped>
    .pages-dashboard {
        width: 100%;
        max-width: 1440px;
        margin: 0 auto;
        padding: 18px 0 44px;
        color: var(--huset-text, #191919);
    }

        .pages-dashboard .create-page-link {
            min-height: 48px;
            padding: 12px 20px;
            border-radius: 13px;
            background: #302c29;
            border: 1px solid #302c29;
            white-space: nowrap;
        }

    .page-stats {
        margin-bottom: 28px;
    }

    /* Fælles områder */

    .global-section {
        margin-bottom: 29px;
    }

    .section-title {
        margin-bottom: 12px;
    }

        .section-title h2,
        .list-heading h2 {
            margin: 0;
            font-size: 21px;
            font-weight: 800;
        }

        .section-title p {
            margin: 5px 0 0;
            color: #72706a;
            font-size: 13px;
        }

    .global-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 16px;
    }

    .global-panel {
        border-color: #e8dfd8;
        border-radius: 17px;
        box-shadow: none;
    }

    .global-card {
        display: flex;
        align-items: center;
        gap: 15px;
        min-width: 0;
    }

    .global-icon,
    .group-icon {
        display: grid;
        place-items: center;
        flex-shrink: 0;
        border-radius: 14px;
    }

    .global-icon {
        width: 54px;
        height: 54px;
        color: #80523e;
        background: #f8eee9;
    }

        .global-icon svg {
            width: 27px;
            height: 27px;
        }

    .global-copy {
        min-width: 0;
        flex: 1;
    }

        .global-copy h3 {
            margin: 0 0 5px;
            font-size: 17px;
        }

        .global-copy p {
            margin: 0;
            color: #72706a;
            font-size: 12px;
        }

    /* Sideoversigt */

    .page-content {
        scroll-margin-top: 90px;
    }

    .list-heading {
        display: flex;
        align-items: center;
        gap: 11px;
        margin-bottom: 15px;
    }

    .count {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 4px 10px;
        border-radius: 99px;
        background: #f2eae4;
        color: #655046;
        font-size: 12px;
        font-weight: 750;
    }

    .pages-dashboard .toolbar {
        grid-template-columns: minmax(0, 500px) minmax(180px, 225px);
        gap: 12px;
        margin-bottom: 22px;
    }

    .groups {
        display: flex;
        flex-direction: column;
        gap: 22px;
    }

    .page-group {
        background: rgba(255, 255, 255, .78);
        border-color: #e8dfd8;
        border-radius: 19px;
        box-shadow: none;
    }

    .group-heading {
        display: flex;
        align-items: center;
        gap: 13px;
    }

        .group-heading h3 {
            display: flex;
            align-items: center;
            flex-wrap: wrap;
            gap: 10px;
            margin: 0 0 4px;
            font-size: 19px;
            font-weight: 800;
        }

        .group-heading p {
            margin: 0;
            color: #72706a;
            font-size: 13px;
        }

    .group-icon {
        width: 47px;
        height: 47px;
    }

        .group-icon svg {
            width: 24px;
            height: 24px;
        }

    .group-icon--published {
        color: #236d3c;
        background: #edf5e9;
    }

    .group-icon--draft {
        color: #a56b15;
        background: #fff2e3;
    }

    /* Liste og kolonner */

    .table-header,
    .page-row {
        display: grid;
        grid-template-columns: minmax(170px, 1.5fr) minmax(95px, .7fr) minmax(100px, .6fr) minmax(285px, 1.6fr);
        align-items: center;
        column-gap: 13px;
    }

    .table-header {
        padding: 10px 14px;
        border-radius: 11px;
        background: #f3ece7;
        color: #473b35;
        font-size: 12px;
        font-weight: 750;
    }

    .page-list {
        margin: 0;
        padding: 0;
        list-style: none;
    }

    .page-row {
        min-height: 76px;
        padding: 12px 14px;
        border-bottom: 1px solid #eee6df;
    }

        .page-row:last-child {
            border-bottom: 0;
        }

    .page-name {
        display: flex;
        align-items: center;
        gap: 12px;
        min-width: 0;
    }

    .page-name-copy {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 6px;
        min-width: 0;
    }

        .page-name-copy strong {
            font-size: 14px;
            overflow-wrap: anywhere;
        }

    .thumbnail {
        display: grid;
        place-items: center;
        flex-shrink: 0;
        width: 47px;
        height: 47px;
        object-fit: cover;
        background: #f5f0e9;
        border-radius: 9px;
    }

    .thumbnail--placeholder {
        color: #9a8175;
    }

        .thumbnail--placeholder svg {
            width: 23px;
            height: 23px;
        }

    .page-url {
        color: #68635f;
        font-size: 13px;
        overflow-wrap: anywhere;
    }

    /* SEO-status */

    .seo-missing {
        color: #a15f16;
        font-size: 11px;
        font-weight: 700;
        line-height: 1.4;
    }

    .seo-missing--draft {
        color: #82715f;
    }

    .seo-complete {
        color: #37714d;
        font-size: 11px;
        font-weight: 700;
    }

    /* Handlinger */

    .page-actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 7px;
    }

    .pages-dashboard .small-button {
        min-height: 38px;
        padding: 8px 12px;
        border: 1px solid #d7cac1;
        border-radius: 10px;
        background: #fff;
        color: #302c29;
        font-size: 12px;
        font-weight: 700;
        line-height: 1.3;
        text-decoration: none;
        white-space: nowrap;
    }

        .pages-dashboard .small-button:not(:disabled):hover {
            background: #faf5f1;
            color: #302c29;
        }

    .pages-dashboard .small-button--danger {
        color: #a72c2c;
        background: #fff9f8;
        border-color: #e8c8c4;
    }

        .pages-dashboard .small-button--danger:not(:disabled):hover {
            background: #fdf0ef;
            color: #a72c2c;
        }

    .loading {
        padding: 16px;
        color: #72706a;
        font-size: 14px;
    }

    /* Responsivt layout */

    @media (max-width: 1100px) {
        .table-header,
        .page-row {
            grid-template-columns: minmax(150px, 1.3fr) minmax(85px, .7fr) 100px minmax(235px, 1.5fr);
            gap: 10px;
        }
    }

    @media (max-width: 850px) {
        .global-grid {
            grid-template-columns: 1fr;
        }

        .table-header {
            display: none;
        }

        .page-row {
            display: flex;
            flex-wrap: wrap;
            justify-content: space-between;
            gap: 12px;
            padding: 14px 4px;
        }

        .page-name {
            flex: 1 1 55%;
        }

        .page-actions {
            flex: 1 1 100%;
        }
    }

    @media (max-width: 620px) {
        .pages-dashboard .toolbar {
            grid-template-columns: minmax(0, 1fr);
        }
    }

    @media (max-width: 600px) {
        .pages-dashboard {
            padding-top: 3px;
        }

        .global-card {
            flex-wrap: wrap;
        }

            .global-card .small-button {
                margin-left: auto;
            }

        .group-heading h3 {
            font-size: 17px;
        }

        .page-actions .small-button {
            flex: 1 1 auto;
        }
    }
</style>
