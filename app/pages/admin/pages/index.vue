
<script setup>
    import { computed, ref } from 'vue'
    import { useAdminPagesList } from '~/composables/useAdminPages.js'

    definePageMeta({
        layout: 'admin',
        middleware: 'admin'
    })

    // Hent de eksisterende sider.
    const {
        pages,
        pending,
        error,
        refresh
    } = await useAdminPagesList()

    // Hent antallet af billeder fra mediebiblioteket.
    const {
        data: imageLibrary,
        error: imagesError,
        pending: imagesPending
    } = await useFetch('/api/admin/images', {
        query: {
            view: 'library',
            page: 1,
            limit: 1
        }
    })

    const imageCount = computed(() =>
        Number.isInteger(imageLibrary.value?.total)
            ? imageLibrary.value.total
            : null
    )

    // Søgning og handlinger.
    const search = ref('')
    const statusFilter = ref('all')

    const duplicatingId = ref('')
    const deletingId = ref('')

    const actionError = ref('')
    const actionSuccess = ref('')

    // Opdel sider efter publiceringsstatus.
    const allPages = computed(() =>
        Array.isArray(pages.value)
            ? pages.value
            : []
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

    // Søgning og filtrering ændrer kun visningen.
    const filteredPages = computed(() => {
        const query = search.value
            .trim()
            .toLocaleLowerCase('da-DK')

        return allPages.value.filter(page => {
            const text =
                `${page.title ?? ''} ${page.slug ?? ''}`
                    .toLocaleLowerCase('da-DK')

            const matchesSearch =
                !query || text.includes(query)

            const matchesStatus =
                statusFilter.value === 'all' ||
                (
                    statusFilter.value === 'published'
                        ? page.status === 'published'
                        : page.status !== 'published'
                )

            return matchesSearch && matchesStatus
        })
    })

    // Brug samme ikoner og statusfarver
    // både i oversigten og i grupperne.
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

        if (statusFilter.value === 'all') {
            return result
        }

        return result.filter(
            group => group.id === statusFilter.value
        )
    })

    // Vis den offentlige URL.
    function pagePath(page) {
        return page.slug === 'forside'
            ? '/'
            : `/${page.slug}`
    }

    // Find det første billede på siden.
    function pageThumbnail(page) {
        for (const section of page.sections ?? []) {
            if (
                typeof section.image === 'string' &&
                section.image.trim()
            ) {
                return section.image
            }

            const firstGalleryImage = section.images?.find?.(
                image =>
                    typeof image?.url === 'string' &&
                    image.url.trim()
            )

            if (firstGalleryImage) {
                return firstGalleryImage.url
            }
        }

        return ''
    }

    // Duplikér en eksisterende side som kladde.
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

            // Åbn den nye kladde til redigering.
            await navigateTo(
                `/admin/pages/${result.id}`
            )
        } catch (requestError) {
            actionError.value =
                requestError?.data?.statusMessage ||
                'Siden kunne ikke duplikeres.'
        } finally {
            duplicatingId.value = ''
        }
    }

    // Slet en side efter bekræftelse.
    async function deletePage(page) {
        if (
            duplicatingId.value ||
            deletingId.value ||
            page.slug === 'forside'
        ) {
            return
        }

        const warning =
            page.status === 'published'
                ? '\n\nADVARSEL: Siden er publiceret og vil forsvinde fra hjemmesiden.'
                : ''

        const confirmed = window.confirm(
            `Vil du slette siden "${page.title}"?\n\n` +
            'Siden og dens indhold slettes permanent.' +
            warning +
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

            // Opdater listen efter sletning.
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

        <!-- OVERSKRIFT -->
        <header class="page-intro">
            <div>
                <h1>Administrer sider</h1>
                <p>
                    Opret, rediger og optimér siderne i CMS'et.
                </p>
            </div>

            <NuxtLink to="/admin/pages/create"
                      class="primary-button">
                <span aria-hidden="true">＋</span>
                Opret ny side
            </NuxtLink>
        </header>

        <!-- OVERBLIK -->
        <div class="page-stats"
             aria-label="Overblik over sider">
            <!-- PUBLICEREDE SIDER: GRØN GLOBUS -->
            <div class="page-stat">
                <span class="stat-symbol stat-symbol--green">
                    <svg viewBox="0 0 24 24"
                         fill="none"
                         stroke="currentColor"
                         stroke-width="1.8"
                         stroke-linecap="round"
                         stroke-linejoin="round"
                         aria-hidden="true">
                        <circle cx="12"
                                cy="12"
                                r="9" />
                        <path d="M3 12h18" />
                        <path d="M12 3a15 15 0 0 1 0 18" />
                        <path d="M12 3a15 15 0 0 0 0 18" />
                    </svg>
                </span>

                <div>
                    <strong>
                        {{
                            pending || error
                                ? '—'
                                : publishedPages.length
                        }}
                    </strong>
                    <span>Publicerede sider</span>
                </div>
            </div>

            <!-- IKKE PUBLICEREDE SIDER: ORANGE BLYANT -->
            <div class="page-stat">
                <span class="stat-symbol stat-symbol--amber">
                    <svg viewBox="0 0 24 24"
                         fill="none"
                         stroke="currentColor"
                         stroke-width="1.8"
                         stroke-linecap="round"
                         stroke-linejoin="round"
                         aria-hidden="true">
                        <path d="m4 20 4-.8L20 7a2 2 0 0 0-3-3L5 16l-1 4Z" />
                    </svg>
                </span>

                <div>
                    <strong>
                        {{
                            pending || error
                                ? '—'
                                : draftPages.length
                        }}
                    </strong>
                    <span>Ikke publicerede sider</span>
                </div>
            </div>

            <!-- MEDIEBIBLIOTEK: LILLA BILLED-IKON -->
            <div class="page-stat">
                <span class="stat-symbol stat-symbol--purple">
                    <svg viewBox="0 0 24 24"
                         fill="none"
                         stroke="currentColor"
                         stroke-width="1.8"
                         stroke-linecap="round"
                         stroke-linejoin="round"
                         aria-hidden="true">
                        <rect x="3"
                              y="3"
                              width="18"
                              height="18"
                              rx="2" />
                        <circle cx="8"
                                cy="8"
                                r="1.5" />
                        <path d="m3 17 5-5 4 4 3-3 6 6" />
                    </svg>
                </span>

                <div>
                    <strong>
                        {{
                            imagesPending ||
                            imagesError ||
                            imageCount === null
                                ? '—'
                                : imageCount
                        }}
                    </strong>
                    <span>Billeder i mediebiblioteket</span>
                </div>
            </div>
        </div>

        <!-- FÆLLES OMRÅDER -->
        <section class="global-section"
                 aria-labelledby="global-title">
            <div class="section-title">
                <h2 id="global-title">
                    Fælles områder
                </h2>

                <p>
                    Header og footer vises på alle sider
                    og kan ikke slettes.
                </p>
            </div>

            <div class="global-grid">

                <!-- HEADER -->
                <article class="global-card">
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
                        <p>Logo, navigation og udseende</p>
                    </div>

                    <NuxtLink to="/admin/settings#header"
                              class="small-button">
                        Rediger
                    </NuxtLink>
                </article>

                <!-- FOOTER -->
                <article class="global-card">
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
                              class="small-button">
                        Rediger
                    </NuxtLink>
                </article>
            </div>
        </section>

        <!-- DINE SIDER -->
        <section class="page-content"
                 aria-labelledby="your-pages-title">
            <div class="list-heading">
                <h2 id="your-pages-title">
                    Dine sider
                </h2>

                <span class="count">
                    {{ allPages.length }}
                </span>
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

            <!-- SØGNING OG FILTER -->
            <div class="toolbar">
                <label class="search-box">
                    <svg viewBox="0 0 24 24"
                         fill="none"
                         stroke="currentColor"
                         stroke-width="1.8"
                         aria-hidden="true">
                        <circle cx="11"
                                cy="11"
                                r="7" />
                        <path d="m16 16 5 5" />
                    </svg>

                    <input v-model="search"
                           type="search"
                           placeholder="Søg efter side eller URL..."
                           aria-label="Søg efter side eller URL" />
                </label>

                <label class="select-box">
                    <span class="sr-only">
                        Filtrer efter publicering
                    </span>

                    <select v-model="statusFilter">
                        <option value="all">
                            Alle sider
                        </option>

                        <option value="published">
                            Publicerede sider
                        </option>

                        <option value="draft">
                            Ikke publicerede sider
                        </option>
                    </select>
                </label>
            </div>

            <!-- INDLÆSNING -->
            <p v-if="pending"
               class="loading">
                Henter sider...
            </p>

            <MoleculesAlertMessage v-else-if="error"
                                   variant="error">
                Der opstod en fejl ved hentning af sider.
            </MoleculesAlertMessage>

            <!-- INGEN SIDER -->
            <div v-else-if="allPages.length === 0"
                 class="empty">
                Ingen sider endnu.

                <NuxtLink to="/admin/pages/create">
                    Opret din første side
                </NuxtLink>.
            </div>

            <!-- PUBLICERET / IKKE PUBLICERET -->
            <div v-else
                 class="groups">
                <section v-for="group in groups"
                         :key="group.id"
                         class="group">
                    <!-- GRUPPEOVERSKRIFT -->
                    <header class="group-heading">
                        <div class="group-heading-main">

                            <span class="group-icon"
                                  :class="`group-icon--${group.id}`"
                                  aria-hidden="true">
                                <!-- SAMME GLOBUS SOM ØVERST -->
                                <svg v-if="group.id === 'published'"
                                     viewBox="0 0 24 24"
                                     fill="none"
                                     stroke="currentColor"
                                     stroke-width="1.8"
                                     stroke-linecap="round"
                                     stroke-linejoin="round">
                                    <circle cx="12"
                                            cy="12"
                                            r="9" />
                                    <path d="M3 12h18" />
                                    <path d="M12 3a15 15 0 0 1 0 18" />
                                    <path d="M12 3a15 15 0 0 0 0 18" />
                                </svg>

                                <!-- SAMME BLYANT SOM ØVERST -->
                                <svg v-else
                                     viewBox="0 0 24 24"
                                     fill="none"
                                     stroke="currentColor"
                                     stroke-width="1.8"
                                     stroke-linecap="round"
                                     stroke-linejoin="round">
                                    <path d="m4 20 4-.8L20 7a2 2 0 0 0-3-3L5 16l-1 4Z" />
                                </svg>
                            </span>

                            <div>
                                <h3>
                                    {{ group.title }}

                                    <span class="group-count">
                                        {{ group.items.length }}
                                    </span>
                                </h3>

                                <p>{{ group.description }}</p>
                            </div>
                        </div>
                    </header>

                    <!-- TOM GRUPPE -->
                    <div v-if="group.items.length === 0"
                         class="empty-group">
                        {{
                            search.trim()
                                ? 'Ingen sider matcher søgningen.'
                                : 'Ingen sider i denne gruppe.'
                        }}
                    </div>

                    <!-- LISTE MED SIDER -->
                    <div v-else
                         class="table-wrap">
                        <div class="table-header"
                             aria-hidden="true">
                            <span>Titel</span>
                            <span>URL</span>
                            <span>Status</span>
                            <span>Handlinger</span>
                        </div>

                        <ul class="page-list">
                            <li v-for="page in group.items"
                                :key="page._id"
                                class="page-row">
                                <!-- TITEL OG BILLEDE -->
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

                                    <strong>
                                        {{ page.title }}
                                    </strong>
                                </div>

                                <!-- URL -->
                                <span class="page-url">
                                    {{ pagePath(page) }}
                                </span>

                                <!-- STATUS -->
                                <div class="status-cell">
                                    <span class="status-badge"
                                          :class="
                                            group.id === 'published'
                                                ? 'status-badge--published'
                                                : 'status-badge--draft'
                                        ">
                                        <span class="dot"></span>

                                        {{
                                            group.id === 'published'
                                                ? 'Publiceret'
                                                : 'Kladde'
                                        }}
                                    </span>
                                </div>

                                <!-- HANDLINGER -->
                                <div class="page-actions">

                                    <!-- SEO -->
                                    <NuxtLink :to="`/admin/pages/${page._id}/seo`"
                                              class="small-button">
                                        SEO
                                    </NuxtLink>

                                    <!-- DUPLIKÉR -->
                                    <button type="button"
                                            class="small-button"
                                            :disabled="Boolean(duplicatingId || deletingId)"
                                            @click="duplicatePage(page)">
                                        {{
                                            duplicatingId === String(page._id)
                                                ? 'Kopierer...'
                                                : 'Duplikér'
                                        }}
                                    </button>

                                    <!-- REDIGER -->
                                    <NuxtLink :to="`/admin/pages/${page._id}`"
                                              class="small-button">
                                        Rediger
                                    </NuxtLink>

                                    <!-- SLET -->
                                    <button v-if="page.slug !== 'forside'"
                                            type="button"
                                            class="small-button small-button--danger"
                                            :disabled="Boolean(duplicatingId || deletingId)"
                                            @click="deletePage(page)">
                                        {{
                                            deletingId === String(page._id)
                                                ? 'Sletter...'
                                                : 'Slet'
                                        }}
                                    </button>
                                </div>
                            </li>
                        </ul>
                    </div>
                </section>
            </div>
        </section>
    </section>
</template>

<style scoped>
    /* GRUNDLAYOUT */
    .pages-dashboard {
        max-width: 1440px;
        margin: 0 auto;
        padding: 18px 0 44px;
        color: var(--huset-text, #191919);
    }

    /* SIDEOVERSKRIFT */
    .page-intro {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 20px;
        flex-wrap: wrap;
        margin-bottom: 26px;
    }

        .page-intro h1 {
            margin: 0 0 9px;
            font-size: clamp(31px, 3.5vw, 44px);
            font-weight: 850;
            letter-spacing: -.04em;
        }

        .page-intro p {
            margin: 0;
            color: var(--huset-muted, #72706a);
            font-size: 15px;
        }

    .primary-button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 9px;
        min-height: 48px;
        padding: 12px 20px;
        color: #fff;
        background: #302c29;
        border: 1px solid #302c29;
        border-radius: 13px;
        font-weight: 750;
        text-decoration: none;
        white-space: nowrap;
    }

        .primary-button:hover {
            color: #fff;
            background: #494039;
        }

    /* OVERBLIKSKORT */
    .page-stats {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 16px;
        margin-bottom: 28px;
    }

    .page-stat {
        display: flex;
        align-items: center;
        gap: 15px;
        padding: 16px 21px;
        background: #fff;
        border: 1px solid #e8dfd8;
        border-radius: 18px;
        box-shadow: 0 3px 14px rgba(49, 37, 28, .035);
    }

    /* Samme ikonstørrelse i alle tre oversigtskort */
    .stat-symbol {
        display: grid;
        place-items: center;
        width: 53px;
        height: 53px;
        border-radius: 14px;
        flex-shrink: 0;
    }

        .stat-symbol svg {
            width: 27px;
            height: 27px;
        }

    /* Status: Publiceret = grøn */
    .stat-symbol--green {
        color: #236d3c;
        background: #edf5e9;
    }

    /* Status: Kladde = orange */
    .stat-symbol--amber {
        color: #a56b15;
        background: #fff2e3;
    }

    /* Emne: Mediebibliotek = lilla */
    .stat-symbol--purple {
        color: #765bad;
        background: #f1ecf9;
    }

    .page-stat > div {
        display: flex;
        flex-direction: column;
        gap: 3px;
    }

    .page-stat strong {
        font-size: 26px;
        line-height: 1;
    }

    .page-stat div span {
        font-size: 13px;
        color: #68635f;
    }

    /* HEADER OG FOOTER */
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

    .global-card {
        display: flex;
        align-items: center;
        gap: 15px;
        padding: 16px;
        min-width: 0;
        background: white;
        border: 1px solid #e8dfd8;
        border-radius: 17px;
        box-shadow: 0 3px 12px rgba(49, 37, 28, .035);
    }

    .global-icon {
        width: 54px;
        height: 54px;
        display: grid;
        place-items: center;
        flex-shrink: 0;
        color: #80523e;
        background: #f8eee9;
        border-radius: 14px;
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

    /* DINE SIDER */
    .list-heading {
        display: flex;
        align-items: center;
        gap: 11px;
        margin-bottom: 15px;
    }

    .count,
    .group-count {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border-radius: 99px;
        background: #f2eae4;
        padding: 4px 10px;
        font-size: 12px;
        font-weight: 750;
        color: #655046;
    }

    /* SØGNING */
    .toolbar {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
        margin-bottom: 22px;
    }

    .search-box {
        display: flex;
        align-items: center;
        gap: 10px;
        flex: 1 1 310px;
        max-width: 500px;
        min-height: 47px;
        padding: 0 13px;
        border: 1px solid #d9cdc5;
        border-radius: 13px;
        background: #fff;
    }

        .search-box svg {
            flex-shrink: 0;
            width: 20px;
            height: 20px;
            color: #68635f;
        }

        .search-box input {
            flex: 1;
            width: 100%;
            min-width: 0;
            min-height: 44px;
            border: 0;
            outline: 0;
            background: transparent;
            color: #242321;
            font-size: 14px;
        }

    .select-box select {
        min-width: 190px;
        min-height: 47px;
        padding: 0 14px;
        border: 1px solid #d9cdc5;
        border-radius: 13px;
        background: #fff;
        color: #242321;
        font-size: 14px;
    }

    /* GRUPPER */
    .groups {
        display: flex;
        flex-direction: column;
        gap: 22px;
    }

    .group {
        overflow: hidden;
        padding: 17px;
        background: rgba(255, 255, 255, .78);
        border: 1px solid #e8dfd8;
        border-radius: 19px;
        box-shadow: 0 3px 13px rgba(49, 37, 28, .04);
    }

    .group-heading {
        margin-bottom: 13px;
    }

    .group-heading-main {
        display: flex;
        align-items: center;
        gap: 13px;
    }

    .group-icon {
        display: grid;
        place-items: center;
        flex-shrink: 0;
        width: 47px;
        height: 47px;
        border-radius: 14px;
    }

        .group-icon svg {
            width: 24px;
            height: 24px;
        }

    /* Samme farver som ikonerne øverst */
    .group-icon--published {
        background: #edf5e9;
        color: #236d3c;
    }

    .group-icon--draft {
        background: #fff2e3;
        color: #a56b15;
    }

    .group-heading h3 {
        display: flex;
        align-items: center;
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

    /* SIDEOVERSIGT */
    .table-wrap {
        width: 100%;
    }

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
        min-height: 69px;
        padding: 9px 14px;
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

        .page-name strong {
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

    /* STATUS */
    .status-badge {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 7px 10px;
        border-radius: 99px;
        white-space: nowrap;
        font-size: 12px;
    }

    .status-badge--published {
        background: #eaf5e8;
        color: #226e3d;
    }

    .status-badge--draft {
        background: #fff1df;
        color: #975e12;
    }

    .dot {
        width: 7px;
        height: 7px;
        background: currentColor;
        border-radius: 50%;
    }

    /* KNAPPER */
    .page-actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 7px;
    }

    .small-button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-height: 38px;
        padding: 8px 12px;
        border-radius: 10px;
        border: 1px solid #d7cac1;
        background: white;
        color: #302c29;
        text-decoration: none;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
    }

        .small-button:hover {
            background: #faf5f1;
            color: #302c29;
        }

        .small-button:disabled {
            opacity: .5;
            cursor: wait;
        }

    .small-button--danger {
        border-color: #e8c8c4;
        color: #a72c2c;
        background: #fff9f8;
    }

        .small-button--danger:hover {
            color: #a72c2c;
            background: #fdf0ef;
        }

    /* ØVRIGE */
    .empty,
    .empty-group,
    .loading {
        padding: 16px;
        color: #72706a;
        font-size: 14px;
    }

    .empty-group {
        background: #f9f6f2;
        border-radius: 11px;
    }

    .pages-dashboard :is( a, button, input, select ):focus-visible {
        outline: 2px solid #302c29;
        outline-offset: 3px;
    }

    .sr-only {
        position: absolute;
        width: 1px;
        height: 1px;
        padding: 0;
        margin: -1px;
        overflow: hidden;
        clip: rect(0, 0, 0, 0);
        white-space: nowrap;
        border: 0;
    }

    /* RESPONSIVT */
    @media (max-width: 1080px) {
        .table-header,
        .page-row {
            grid-template-columns: minmax(150px, 1.3fr) minmax(85px, .7fr) 100px minmax(235px, 1.5fr);
            gap: 10px;
        }
    }

    @media (max-width: 850px) {
        .page-stats {
            grid-template-columns: 1fr;
        }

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
            align-items: center;
            gap: 12px;
            padding: 14px 4px;
        }

        .page-name {
            flex: 1 1 55%;
        }

        .page-url {
            flex: 0 1 auto;
        }

        .status-cell {
            flex: 1 1 auto;
        }

        .page-actions {
            flex: 1 1 100%;
        }
    }

    @media (max-width: 600px) {
        .pages-dashboard {
            padding-top: 3px;
        }

        .page-intro {
            align-items: stretch;
        }

            .page-intro h1 {
                font-size: 30px;
            }

        .primary-button {
            width: 100%;
        }

        .page-stats {
            gap: 9px;
        }

        .page-stat {
            padding: 12px;
            gap: 9px;
        }

        .stat-symbol {
            width: 43px;
            height: 43px;
        }

            .stat-symbol svg {
                width: 23px;
                height: 23px;
            }

        .page-stat strong {
            font-size: 22px;
        }

        .page-stat div span {
            font-size: 11px;
        }

        .global-card {
            flex-wrap: wrap;
        }

            .global-card .small-button {
                margin-left: auto;
            }

        .toolbar {
            flex-direction: column;
        }

        .search-box {
            flex: initial;
            max-width: none;
        }

        .select-box select {
            width: 100%;
        }

        .group {
            padding: 13px;
        }

        .group-heading h3 {
            font-size: 17px;
        }

        .page-actions .small-button {
            flex: 1 1 auto;
        }
    }
</style>
