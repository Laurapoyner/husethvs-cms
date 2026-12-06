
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

    // Kun de publicerede sider tælles i kortet.
    const publishedMissingSeoCount = computed(() =>
        publishedPages.value.filter(
            page => missingSeoFields(page).length > 0
        ).length
    )

    // Men klik viser alle sider med SEO-mangler.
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

        <header class="page-intro">
            <div>
                <h1>Administrer sider</h1>
                <p>
                    Opret, rediger og optimér siderne i CMS'et.
                </p>
            </div>

            <NuxtLink to="/admin/pages/create"
                      class="primary-button">
                ＋ Opret ny side
            </NuxtLink>
        </header>

        <!-- OVERSIGT -->
        <div class="page-stats">

            <div class="page-stat">
                <span class="stat-symbol stat-symbol--green"
                      aria-hidden="true">
                    <svg viewBox="0 0 24 24"
                         fill="none"
                         stroke="currentColor"
                         stroke-width="1.8">
                        <circle cx="12" cy="12" r="9" />
                        <path d="M3 12h18" />
                        <path d="M12 3a15 15 0 0 1 0 18" />
                        <path d="M12 3a15 15 0 0 0 0 18" />
                    </svg>
                </span>

                <div class="stat-copy">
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

            <div class="page-stat">
                <span class="stat-symbol stat-symbol--amber"
                      aria-hidden="true">
                    <svg viewBox="0 0 24 24"
                         fill="none"
                         stroke="currentColor"
                         stroke-width="1.8">
                        <path d="m4 20 4-.8L20 7a2 2 0 0 0-3-3L5 16l-1 4Z" />
                    </svg>
                </span>

                <div class="stat-copy">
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

            <!-- SEO: KUN PUBLICERET ANTAL -->
            <button type="button"
                    class="page-stat page-stat--clickable"
                    :disabled="pending || Boolean(error)"
                    aria-label="Vis alle sider med SEO-mangler"
                    @click="showMissingSeo">
                <span class="stat-symbol stat-symbol--blue"
                      aria-hidden="true">
                    <svg viewBox="0 0 24 24"
                         fill="none"
                         stroke="currentColor"
                         stroke-width="1.8">
                        <circle cx="11" cy="11" r="7" />
                        <path d="m16 16 5 5" />
                    </svg>
                </span>

                <span class="stat-copy">
                    <strong>
                        {{
                            pending || error
                                ? '—'
                                : publishedMissingSeoCount
                        }}
                    </strong>
                    <span>Publicerede sider mangler SEO</span>
                </span>
            </button>

            <div class="page-stat">
                <span class="stat-symbol stat-symbol--purple"
                      aria-hidden="true">
                    <svg viewBox="0 0 24 24"
                         fill="none"
                         stroke="currentColor"
                         stroke-width="1.8">
                        <rect x="3"
                              y="3"
                              width="18"
                              height="18"
                              rx="2" />
                        <circle cx="8" cy="8" r="1.5" />
                        <path d="m3 17 5-5 4 4 3-3 6 6" />
                    </svg>
                </span>

                <div class="stat-copy">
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

        <!-- HEADER OG FOOTER -->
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
                <article class="global-card">
                    <span class="global-icon" aria-hidden="true">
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

                <article class="global-card">
                    <span class="global-icon" aria-hidden="true">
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

        <!-- SIDEOVERSIGT -->
        <section id="dine-sider"
                 ref="pageListSection"
                 class="page-content">
            <div class="list-heading">
                <h2>Dine sider</h2>
                <span class="count">{{ allPages.length }}</span>
            </div>

            <MoleculesAlertMessage v-if="actionError"
                                   variant="error">
                {{ actionError }}
            </MoleculesAlertMessage>

            <MoleculesAlertMessage v-if="actionSuccess"
                                   variant="success">
                {{ actionSuccess }}
            </MoleculesAlertMessage>

            <div class="toolbar">
                <label class="search-box">
                    <svg viewBox="0 0 24 24"
                         fill="none"
                         stroke="currentColor"
                         stroke-width="1.8">
                        <circle cx="11" cy="11" r="7" />
                        <path d="m16 16 5 5" />
                    </svg>

                    <input v-model="search"
                           type="search"
                           placeholder="Søg efter side eller URL..."
                           aria-label="Søg efter side eller URL" />
                </label>

                <label class="select-box">
                    <span class="sr-only">Filtrer sider</span>

                    <select v-model="statusFilter">
                        <option value="all">Alle sider</option>
                        <option value="published">
                            Publicerede sider
                        </option>
                        <option value="draft">
                            Ikke publicerede sider
                        </option>
                        <option value="missing-seo">
                            Alle sider med SEO-mangler
                        </option>
                    </select>
                </label>
            </div>

            <p v-if="pending" class="loading">
                Henter sider...
            </p>

            <MoleculesAlertMessage v-else-if="error"
                                   variant="error">
                Siderne kunne ikke hentes.
            </MoleculesAlertMessage>

            <div v-else-if="allPages.length === 0"
                 class="empty">
                Ingen sider endnu.
                <NuxtLink to="/admin/pages/create">
                    Opret din første side
                </NuxtLink>.
            </div>

            <div v-else class="groups">
                <section v-for="group in groups"
                         :key="group.id"
                         class="group">
                    <header class="group-heading">
                        <div class="group-heading-main">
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
                                    <span class="group-count">
                                        {{ group.items.length }}
                                    </span>
                                </h3>
                                <p>{{ group.description }}</p>
                            </div>
                        </div>
                    </header>

                    <div v-if="group.items.length === 0"
                         class="empty-group">
                        {{
                            statusFilter === 'missing-seo'
                                ? 'Ingen sider med SEO-mangler i denne gruppe.'
                                : search.trim()
                                    ? 'Ingen sider matcher søgningen.'
                                    : 'Ingen sider i denne gruppe.'
                        }}
                    </div>

                    <div v-else class="table-wrap">
                        <div class="table-header" aria-hidden="true">
                            <span>Titel og SEO</span>
                            <span>URL</span>
                            <span>Status</span>
                            <span>Handlinger</span>
                        </div>

                        <ul class="page-list">
                            <li v-for="page in group.items"
                                :key="page._id"
                                class="page-row">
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
                                        <strong>{{ page.title }}</strong>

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

                                <span class="page-url">
                                    {{ pagePath(page) }}
                                </span>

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

                                <div class="page-actions">
                                    <NuxtLink :to="`/admin/pages/${page._id}/seo`"
                                              class="small-button">
                                        SEO
                                    </NuxtLink>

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

                                    <NuxtLink :to="`/admin/pages/${page._id}`"
                                              class="small-button">
                                        Rediger
                                    </NuxtLink>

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
    .pages-dashboard {
        width: 100%;
        max-width: 1440px;
        margin: 0 auto;
        padding: 18px 0 44px;
        color: #191919;
    }

    .page-intro {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 20px;
        margin-bottom: 26px;
    }

        .page-intro h1 {
            margin: 0 0 9px;
            font-size: clamp(31px, 3.5vw, 44px);
            font-weight: 850;
            letter-spacing: -.04em;
        }

        .page-intro p,
        .section-title p,
        .group-heading p {
            margin: 0;
            color: #72706a;
        }

        .page-intro p {
            font-size: 15px;
        }

    .primary-button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-height: 48px;
        padding: 12px 20px;
        border-radius: 13px;
        background: #302c29;
        border: 1px solid #302c29;
        color: #fff;
        font-weight: 750;
        text-decoration: none;
        white-space: nowrap;
    }

    .page-stats {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 16px;
        margin-bottom: 28px;
    }

    .page-stat {
        display: flex;
        align-items: center;
        gap: 14px;
        min-width: 0;
        min-height: 102px;
        padding: 16px;
        background: #fff;
        border: 1px solid #e8dfd8;
        border-radius: 18px;
        box-shadow: 0 3px 14px rgba(49, 37, 28, .035);
    }

    .stat-symbol {
        display: grid;
        place-items: center;
        flex-shrink: 0;
        width: 53px;
        height: 53px;
        border-radius: 14px;
    }

        .stat-symbol svg {
            width: 27px;
            height: 27px;
        }

    .stat-symbol--green {
        color: #236d3c;
        background: #edf5e9;
    }

    .stat-symbol--amber {
        color: #a56b15;
        background: #fff2e3;
    }

    .stat-symbol--blue {
        color: #3475a5;
        background: #edf4fb;
    }

    .stat-symbol--purple {
        color: #765bad;
        background: #f1ecf9;
    }

    .stat-copy {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 4px;
        min-width: 0;
        text-align: left;
    }

        .stat-copy strong {
            font-size: 26px;
            line-height: 1;
            color: #191919;
        }

        .stat-copy > span {
            font-size: 12px;
            line-height: 1.35;
            color: #68635f;
        }

    .page-stat--clickable {
        appearance: none;
        width: 100%;
        font: inherit;
        text-align: left;
        cursor: pointer;
        transition: background .15s, border-color .15s;
    }

        .page-stat--clickable:hover {
            background: #f5f9fd;
            border-color: #b6cee0;
        }

        .page-stat--clickable:disabled {
            opacity: .6;
            cursor: wait;
        }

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
            margin-top: 5px;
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
        min-width: 0;
        padding: 16px;
        background: #fff;
        border: 1px solid #e8dfd8;
        border-radius: 17px;
    }

    .global-icon {
        display: grid;
        place-items: center;
        flex-shrink: 0;
        width: 54px;
        height: 54px;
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

    .page-content {
        scroll-margin-top: 90px;
    }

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
        padding: 4px 10px;
        border-radius: 99px;
        background: #f2eae4;
        color: #655046;
        font-size: 12px;
        font-weight: 750;
    }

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
            outline: none;
            background: transparent;
            color: #242321;
            font-size: 14px;
        }

    .select-box select {
        min-width: 220px;
        min-height: 47px;
        padding: 0 14px;
        border: 1px solid #d9cdc5;
        border-radius: 13px;
        background: #fff;
        color: #242321;
        font-size: 14px;
    }

    .groups {
        display: flex;
        flex-direction: column;
        gap: 22px;
    }

    .group {
        overflow: hidden;
        padding: 17px;
        background: rgba(255,255,255,.78);
        border: 1px solid #e8dfd8;
        border-radius: 19px;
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

    .group-icon--published {
        color: #236d3c;
        background: #edf5e9;
    }

    .group-icon--draft {
        color: #a56b15;
        background: #fff2e3;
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
        font-size: 13px;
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
        color: #226e3d;
        background: #eaf5e8;
    }

    .status-badge--draft {
        color: #975e12;
        background: #fff1df;
    }

    .dot {
        width: 7px;
        height: 7px;
        background: currentColor;
        border-radius: 50%;
    }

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
        border: 1px solid #d7cac1;
        border-radius: 10px;
        background: #fff;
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
        color: #a72c2c;
        background: #fff9f8;
        border-color: #e8c8c4;
    }

        .small-button--danger:hover {
            background: #fdf0ef;
        }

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

    @media (max-width: 1100px) {
        .page-stats {
            grid-template-columns: repeat(2, minmax(0, 1fr));
        }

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
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 9px;
        }

        .page-stat {
            flex-direction: column;
            align-items: flex-start;
            gap: 9px;
            padding: 12px;
            min-height: 128px;
        }

        .stat-symbol {
            width: 40px;
            height: 40px;
        }

            .stat-symbol svg {
                width: 22px;
                height: 22px;
            }

        .stat-copy strong {
            font-size: 23px;
        }

        .stat-copy > span {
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

    @media (prefers-reduced-motion: reduce) {
        .page-stat--clickable {
            transition: none;
        }
    }
</style>
