
<script setup>
    import { computed } from 'vue'

    import AdminPageHeader from '~/components/molecules/AdminPageHeader.vue'
    import AdminCard from '~/components/molecules/AdminCard.vue'
    import ProgressBar from '~/components/atoms/ProgressBar.vue'
    import AlertMessage from '~/components/molecules/AlertMessage.vue'

    definePageMeta({
        layout: 'admin',
        middleware: 'admin'
    })

    // Henter virksomhedens navn.
    const { data: business } = await useFetch(
        '/api/admin/structured-data'
    )

    const businessName = computed(() =>
        business.value?.name?.trim() || ''
    )

    // Velkomsttekst med virksomhedens navn.
    const welcomeText = computed(() => {
        const name = businessName.value
            ? `${businessName.value} CMS`
            : 'dit CMS'

        return `Velkommen til ${name}. Her får du et hurtigt overblik og nem adgang til at administrere din hjemmeside.`
    })

    // Statistik for sider, SEO og billeder.
    const {
        data: dashboard,
        error,
        refresh
    } = await useFetch('/api/admin/dashboard-stats', {
        default: () => null
    })

    const pageStats = computed(() => dashboard.value?.pages)
    const seoStats = computed(() => dashboard.value?.seo)
    const imageStats = computed(() => dashboard.value?.images)

    function numberOrDash(value) {
        return typeof value === 'number' ? value : '—'
    }

    function percentage(filled, total) {
        if (!total || typeof filled !== 'number') return 0

        return Math.max(
            0,
            Math.min(100, Math.round(100 * filled / total))
        )
    }

    const seoPercent = computed(() =>
        percentage(
            seoStats.value?.filled,
            seoStats.value?.total
        )
    )

    const altPercent = computed(() =>
        percentage(
            imageStats.value?.altFilled,
            imageStats.value?.total
        )
    )

    const descriptionPercent = computed(() =>
        percentage(
            imageStats.value?.descriptionFilled,
            imageStats.value?.total
        )
    )

    // Dashboardets hovedområder.
    const cards = [
        {
            id: 'pages',
            title: 'Sider og indhold',
            description:
                'Opret en ny side, eller fortsæt med at redigere en side.',
            main: {
                label: 'Administrer sider',
                to: '/admin/pages'
            },
            secondary: {
                label: 'Opret ny side',
                to: '/admin/pages/create'
            }
        },
        {
            id: 'media',
            title: 'Mediebibliotek',
            description:
                'Upload billeder, rediger ALT-tekster og se, hvor der mangler billedbeskrivelser.',
            main: {
                label: 'Åbn mediebibliotek',
                to: '/admin/images'
            }
        },
        {
            id: 'settings',
            title: 'Hjemmesideindstillinger',
            description:
                'Administrer logo, favicon, farver, typografi, header og footer.',
            main: {
                label: 'Rediger indstillinger',
                to: '/admin/settings'
            }
        },
        {
            id: 'seo',
            title: 'Virksomhedsdata og SEO',
            description:
                'Administrer virksomhedens oplysninger og strukturerede data til søgemaskiner.',
            main: {
                label: 'Rediger virksomhedsdata',
                to: '/admin/structured-data'
            },
            secondary: {
                label: 'SEO på sider',
                to: '/admin/pages'
            }
        },
        {
            id: 'security',
            title: 'Sikkerhed',
            description:
                'Se godkendte og mislykkede loginforsøg, IP-adresser og eventuelle blokeringer.',
            main: {
                label: 'Se sikkerhed',
                to: '/admin/security'
            }
        }
    ]
</script>

<template>
    <section class="dashboard">

        <!-- VELKOMST -->
        <AdminPageHeader title="Dashboard"
                         :description="welcomeText" />

        <!-- OVERBLIK -->
        <AdminCard class="overview"
                   aria-labelledby="overview-title">

            <div class="overview-heading">

                <h2 id="overview-title">
                    Overblik over din hjemmeside
                </h2>

                <NuxtLink to="/"
                          target="_blank"
                          rel="noopener noreferrer"
                          class="visit-link">

                    <svg viewBox="0 0 24 24"
                         fill="none"
                         stroke="currentColor"
                         stroke-width="1.8"
                         aria-hidden="true">

                        <path d="M13 5h6v6M19 5l-9 9" />
                        <path d="M19 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5" />

                    </svg>

                    Se hjemmeside

                </NuxtLink>

            </div>

            <div class="stats">

                <!-- SIDER -->
                <AdminCard class="stat stat--pages topic-pages"
                           compact>

                    <div class="stat-top">

                        <span class="stat-icon"
                              aria-hidden="true">

                            <svg viewBox="0 0 24 24"
                                 fill="none"
                                 stroke="currentColor"
                                 stroke-width="1.8">

                                <path d="M6 3h8l5 5v13H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
                                <path d="M14 3v6h5" />

                            </svg>

                        </span>

                        <h3>Sider</h3>

                    </div>

                    <div class="page-counts">

                        <div>
                            <strong>
                                {{ numberOrDash(pageStats?.published) }}
                            </strong>

                            <span>Publiceret</span>
                        </div>

                        <span class="counts-divider"
                              aria-hidden="true">
                        </span>

                        <div>
                            <strong>
                                {{ numberOrDash(pageStats?.drafts) }}
                            </strong>

                            <span>Kladder</span>
                        </div>

                    </div>

                </AdminCard>

                <!-- SEO -->
                <AdminCard class="stat stat--seo topic-seo"
                           compact>

                    <div class="stat-top">

                        <span class="stat-icon"
                              aria-hidden="true">

                            <svg viewBox="0 0 24 24"
                                 fill="none"
                                 stroke="currentColor"
                                 stroke-width="1.8">

                                <circle cx="11" cy="11" r="7" />
                                <path d="m16 16 5 5" />

                            </svg>

                        </span>

                        <h3>SEO på sider</h3>

                    </div>

                    <div class="metric-line">

                        <strong>
                            {{ numberOrDash(seoStats?.filled) }}/{{ numberOrDash(seoStats?.total) }}
                        </strong>

                        <span>felter udfyldt</span>

                    </div>

                    <ProgressBar class="topic-progress"
                                 :value="seoPercent"
                                 :max="100"
                                 height="8px"
                                 label="Udfyldte SEO-felter" />

                    <p class="stat-note">

                        <template v-if="seoStats?.total === 0">

                            Ingen publicerede sider endnu.

                        </template>

                        <template v-else-if="seoStats">

                            {{ seoStats.missing }} mangler ·
                            SEO-titel og meta description

                        </template>

                        <template v-else>

                            Henter SEO-status...

                        </template>

                    </p>

                </AdminCard>

                <!-- BILLEDOPLYSNINGER -->
                <AdminCard class="stat stat--media topic-media"
                           compact>

                    <div class="stat-top">

                        <span class="stat-icon"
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

                                <circle cx="8"
                                        cy="8"
                                        r="1.5" />

                                <path d="m3 17 5-5 4 4 3-3 6 6" />

                            </svg>

                        </span>

                        <h3>Billedoplysninger</h3>

                    </div>

                    <div class="image-metric">

                        <div class="image-metric-heading">

                            <span>ALT-tekster</span>

                            <strong>
                                {{ numberOrDash(imageStats?.altFilled) }}/{{ numberOrDash(imageStats?.total) }}
                            </strong>

                        </div>

                        <ProgressBar class="topic-progress"
                                     :value="altPercent"
                                     :max="100"
                                     height="8px"
                                     label="Billeder med standard-ALT-tekst" />

                    </div>

                    <div class="image-metric">

                        <div class="image-metric-heading">

                            <span>Beskrivelser</span>

                            <strong>
                                {{ numberOrDash(imageStats?.descriptionFilled) }}/{{ numberOrDash(imageStats?.total) }}
                            </strong>

                        </div>

                        <ProgressBar class="topic-progress"
                                     :value="descriptionPercent"
                                     :max="100"
                                     height="8px"
                                     label="Billeder med beskrivelse" />

                    </div>

                </AdminCard>

            </div>

            <!-- FEJLBESKED -->
            <AlertMessage v-if="error"
                          class="overview-error"
                          variant="error">

                Oversigtstallene kunne ikke hentes.

                <button type="button"
                        class="retry-button"
                        @click="refresh()">

                    Prøv igen

                </button>

            </AlertMessage>

        </AdminCard>

        <!-- ADMINISTRATION -->
        <section class="management-section"
                 aria-labelledby="management-title">

            <div class="management-heading">

                <h2 id="management-title">
                    Administrer din hjemmeside
                </h2>

                <p>
                    Vælg det område, du ønsker at administrere eller redigere.
                </p>

            </div>

            <div class="card-grid">

                <AdminCard v-for="card in cards"
                           :key="card.id"
                           class="feature-card"
                           :class="`topic-${card.id}`">

                    <div class="card-main">

                        <span class="card-icon"
                              aria-hidden="true">

                            <svg viewBox="0 0 24 24"
                                 fill="none"
                                 stroke="currentColor"
                                 stroke-width="1.8"
                                 stroke-linecap="round"
                                 stroke-linejoin="round">

                                <!-- SIDER -->
                                <template v-if="card.id === 'pages'">

                                    <path d="M6 3h8l5 5v13H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
                                    <path d="M14 3v6h5" />

                                </template>

                                <!-- MEDIER -->
                                <template v-else-if="card.id === 'media'">

                                    <rect x="3"
                                          y="3"
                                          width="18"
                                          height="18"
                                          rx="2" />

                                    <circle cx="8"
                                            cy="8"
                                            r="1.5" />

                                    <path d="m3 17 5-5 4 4 3-3 6 6" />

                                </template>

                                <!-- INDSTILLINGER -->
                                <template v-else-if="card.id === 'settings'">

                                    <path d="M10 3h4l.5 2.4 1.5.8 2.3-.8 2 3.5-1.8 1.6v2l1.8 1.6-2 3.5-2.3-.8-1.5.8L14 21h-4l-.5-2.4-1.5-.8-2.3.8-2-3.5 1.8-1.6v-2L3.2 9l2-3.5 2.3.8 1.5-.8L10 3Z" />

                                    <circle cx="12"
                                            cy="12"
                                            r="3" />

                                </template>

                                <!-- SEO -->
                                <template v-else-if="card.id === 'seo'">

                                    <rect x="3"
                                          y="13"
                                          width="4"
                                          height="8"
                                          rx="1" />

                                    <rect x="10"
                                          y="8"
                                          width="4"
                                          height="13"
                                          rx="1" />

                                    <rect x="17"
                                          y="3"
                                          width="4"
                                          height="18"
                                          rx="1" />

                                </template>

                                <!-- SIKKERHED -->
                                <template v-else>

                                    <path d="M12 2 4 5v6c0 5 3.5 9 8 11 4.5-2 8-6 8-11V5l-8-3Z" />

                                    <path d="m9 12 2 2 4-4" />

                                </template>

                            </svg>

                        </span>

                        <div class="card-copy">

                            <h3>{{ card.title }}</h3>

                            <p>{{ card.description }}</p>

                        </div>

                    </div>

                    <!-- HANDLINGER -->
                    <div class="card-actions">

                        <NuxtLink :to="card.main.to"
                                  class="action action--primary">

                            <span>{{ card.main.label }}</span>

                            <svg viewBox="0 0 24 24"
                                 fill="none"
                                 stroke="currentColor"
                                 stroke-width="2"
                                 aria-hidden="true">

                                <path d="M5 12h14m-6-6 6 6-6 6" />

                            </svg>

                        </NuxtLink>

                        <NuxtLink v-if="card.secondary"
                                  :to="card.secondary.to"
                                  class="action action--secondary">

                            <span v-if="card.id === 'pages'"
                                  aria-hidden="true">

                                ＋

                            </span>

                            {{ card.secondary.label }}

                        </NuxtLink>

                    </div>

                </AdminCard>

            </div>

        </section>

    </section>
</template>

<style scoped>
    .dashboard {
        width: 100%;
        max-width: 1440px;
        margin: 0 auto;
        padding: 18px 0 44px;
        color: var(--huset-text, #191919);
    }

    /* Farver */

    .topic-pages {
        --topic-color: #884d39;
        --topic-soft: #fbeeea;
    }

    .topic-media {
        --topic-color: #765bad;
        --topic-soft: #f1ecf9;
    }

    .topic-settings {
        --topic-color: #37714d;
        --topic-soft: #eef6ec;
    }

    .topic-seo {
        --topic-color: #3475a5;
        --topic-soft: #edf4fb;
    }

    .topic-security {
        --topic-color: #983f68;
        --topic-soft: #f9eaf1;
    }

    /* Overblik */

    .overview {
        margin-bottom: 32px;
        background: rgba(255, 255, 255, .8);
        border-color: #e8dfd8;
        border-radius: 22px;
    }

        .overview > :deep(.admin-card__body) {
            padding: clamp(16px, 2vw, 24px);
        }

    .overview-heading {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 14px;
        margin-bottom: 18px;
    }

        .overview-heading h2 {
            margin: 0;
            font-size: clamp(18px, 1.8vw, 22px);
            font-weight: 800;
        }

    .visit-link {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 9px;
        min-height: 44px;
        padding: 9px 16px;
        border: 1px solid #d5c7be;
        border-radius: 12px;
        background: #fff;
        color: #242321;
        font-size: 13px;
        font-weight: 700;
        text-decoration: none;
    }

        .visit-link svg {
            width: 19px;
            height: 19px;
            flex-shrink: 0;
        }

        .visit-link:hover {
            background: #faf6f2;
        }

    /* Statistik */

    .stats {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        grid-auto-rows: 1fr;
        align-items: stretch;
        gap: 16px;
    }

    .stat {
        display: flex;
        flex-direction: column;
        min-width: 0;
        border-color: #e9e1d9;
        border-radius: 17px;
        box-shadow: none;
    }

        .stat > :deep(.admin-card__body) {
            display: flex;
            flex: 1;
            flex-direction: column;
            gap: 12px;
            padding: 18px;
            box-sizing: border-box;
        }

    .stat-top {
        display: flex;
        align-items: center;
        gap: 12px;
        min-width: 0;
    }

        .stat-top h3 {
            margin: 0;
            font-size: 16px;
            font-weight: 800;
            line-height: 1.3;
            overflow-wrap: anywhere;
        }

    .stat-icon,
    .card-icon {
        display: grid;
        place-items: center;
        flex-shrink: 0;
        color: var(--topic-color);
        background: var(--topic-soft);
    }

    .stat-icon {
        width: 47px;
        height: 47px;
        border-radius: 13px;
    }

        .stat-icon svg {
            width: 26px;
            height: 26px;
        }

    /* Antal sider */

    .page-counts {
        display: flex;
        align-items: center;
        gap: 22px;
        margin: 1px 0 4px;
    }

        .page-counts > div {
            display: flex;
            flex-direction: column;
            gap: 3px;
        }

        .page-counts strong,
        .metric-line strong {
            font-size: 28px;
            line-height: 1.1;
            font-weight: 850;
        }

        .page-counts span:not(.counts-divider),
        .metric-line span {
            color: #625e5a;
            font-size: 12px;
        }

    .counts-divider {
        width: 1px;
        height: 40px;
        background: #ece5df;
    }

    /* SEO og billedoplysninger */

    .metric-line {
        display: flex;
        align-items: baseline;
        flex-wrap: wrap;
        gap: 9px;
    }

    .topic-progress {
        --progress-color: var(--topic-color);
        background: #eeeae6;
    }

    .stat-note {
        margin: 0;
        color: #756d66;
        font-size: 11px;
        line-height: 1.4;
    }

    .image-metric {
        display: flex;
        flex-direction: column;
        gap: 6px;
    }

    .image-metric-heading {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        font-size: 12px;
    }

        .image-metric-heading strong {
            font-size: 12px;
            white-space: nowrap;
        }

    /* Feedback */

    .overview-error {
        margin-top: 16px;
    }

    .retry-button {
        padding: 0 4px;
        border: 0;
        background: transparent;
        color: inherit;
        font: inherit;
        font-weight: 750;
        text-decoration: underline;
        cursor: pointer;
    }

    /* Administration */

    .management-section {
        padding-top: 24px;
        border-top: 1px solid #e4ddd5;
    }

    .management-heading {
        margin-bottom: 20px;
    }

        .management-heading h2 {
            margin: 0 0 7px;
            font-size: 23px;
            font-weight: 800;
            letter-spacing: -.025em;
        }

        .management-heading p {
            margin: 0;
            color: var(--huset-muted, #72706a);
            font-size: 13px;
            line-height: 1.5;
        }

    /* Hovedkort */

    .card-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 22px;
    }

    .feature-card {
        display: flex;
        flex-direction: column;
        min-width: 0;
        border-color: #e8dfd8;
        border-radius: 22px;
        box-shadow: 0 5px 16px rgba(49, 37, 28, .055);
    }

        .feature-card > :deep(.admin-card__body) {
            display: flex;
            flex: 1;
            flex-direction: column;
            justify-content: space-between;
            gap: 24px;
            min-height: 190px;
            padding: clamp(18px, 2vw, 29px);
            box-sizing: border-box;
        }

    .card-main {
        display: flex;
        align-items: flex-start;
        gap: 21px;
        min-width: 0;
    }

    .card-icon {
        width: 70px;
        height: 70px;
        border-radius: 17px;
    }

        .card-icon svg {
            width: 35px;
            height: 35px;
        }

    .card-copy {
        min-width: 0;
    }

        .card-copy h3 {
            margin: 2px 0 9px;
            font-size: clamp(19px, 2vw, 25px);
            line-height: 1.24;
            font-weight: 800;
            overflow-wrap: anywhere;
        }

        .card-copy p {
            margin: 0;
            color: #68635f;
            font-size: 14px;
            line-height: 1.6;
        }

    /* Ensartede handlingsknapper */

    .card-actions {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        align-items: stretch;
        gap: 10px;
        width: 100%;
        max-width: 560px;
        margin-top: auto;
    }

    .action {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        width: 100%;
        min-width: 0;
        height: 52px;
        padding: 8px 12px;
        box-sizing: border-box;
        border: 1px solid transparent;
        border-radius: 12px;
        font-size: 13px;
        line-height: 1.3;
        font-weight: 750;
        text-align: center;
        text-decoration: none;
        overflow-wrap: anywhere;
    }

        .action svg {
            width: 17px;
            height: 17px;
            flex-shrink: 0;
        }

    .action--primary {
        color: #fff;
        background: #302c29;
        border-color: #302c29;
    }

        .action--primary:hover {
            color: #fff;
            background: #494039;
        }

    .action--secondary {
        color: #292522;
        background: #fff;
        border-color: #d5c7be;
    }

        .action--secondary:hover {
            color: #292522;
            background: #faf6f2;
        }

    /* Tilgængelighed */

    .dashboard :is(a, button):focus-visible {
        outline: 2px solid #302c29;
        outline-offset: 3px;
    }

    /* Tablet */

    @media (max-width: 1100px) {

        .stats {
            gap: 12px;
        }

        .stat > :deep(.admin-card__body) {
            padding: 15px;
        }

        .stat-top {
            flex-direction: column;
            align-items: flex-start;
            gap: 9px;
        }

            .stat-top h3 {
                font-size: 14px;
            }

        .stat-icon {
            width: 40px;
            height: 40px;
        }

            .stat-icon svg {
                width: 23px;
                height: 23px;
            }

        .page-counts {
            gap: 14px;
        }

        .card-icon {
            width: 55px;
            height: 55px;
        }

            .card-icon svg {
                width: 28px;
                height: 28px;
            }

        .card-main {
            gap: 15px;
        }

        .feature-card > :deep(.admin-card__body) {
            min-height: 180px;
        }
    }

    @media (max-width: 850px) {

        .card-grid {
            grid-template-columns: 1fr;
            gap: 15px;
        }

        .feature-card > :deep(.admin-card__body) {
            min-height: 0;
            gap: 18px;
        }
    }

    /* Mobil */

    @media (max-width: 600px) {

        .dashboard {
            padding: 8px 0 28px;
        }

        .overview {
            margin-bottom: 24px;
            border-radius: 17px;
        }

            .overview > :deep(.admin-card__body) {
                padding: 12px;
            }

        .overview-heading {
            gap: 10px;
            margin-bottom: 14px;
        }

            .overview-heading h2 {
                font-size: 17px;
            }

        .visit-link {
            min-height: 40px;
            padding: 8px 12px;
            font-size: 12px;
        }

        /* Alle statistikkort har samme størrelse. */

        .stats {
            grid-template-columns: minmax(0, 1fr);
            grid-auto-rows: 1fr;
            gap: 10px;
        }

        .stat {
            border-radius: 13px;
        }

            .stat > :deep(.admin-card__body) {
                gap: 10px;
                padding: 14px;
            }

        .stat-top {
            flex-direction: row;
            align-items: center;
            gap: 9px;
        }

            .stat-top h3 {
                font-size: 14px;
            }

        .stat-icon {
            width: 36px;
            height: 36px;
            border-radius: 10px;
        }

            .stat-icon svg {
                width: 21px;
                height: 21px;
            }

        .page-counts {
            gap: 20px;
        }

            .page-counts strong,
            .metric-line strong {
                font-size: 23px;
            }

        .counts-divider {
            height: 30px;
        }

        .management-section {
            padding-top: 20px;
        }

        .management-heading {
            margin-bottom: 16px;
        }

            .management-heading h2 {
                font-size: 20px;
            }

            .management-heading p {
                font-size: 12px;
            }

        /* Hovedkort på mobil */

        .card-grid {
            gap: 12px;
        }

        .feature-card {
            border-radius: 17px;
        }

            .feature-card > :deep(.admin-card__body) {
                min-height: 0;
                padding: 16px;
                gap: 16px;
            }

        .card-main {
            gap: 12px;
        }

        .card-icon {
            width: 43px;
            height: 43px;
            border-radius: 12px;
        }

            .card-icon svg {
                width: 24px;
                height: 24px;
            }

        .card-copy h3 {
            margin: 0 0 6px;
            font-size: 17px;
        }

        .card-copy p {
            font-size: 13px;
            line-height: 1.5;
        }

        .card-actions {
            gap: 8px;
            max-width: none;
        }

        .action {
            height: 52px;
            padding: 8px;
            font-size: 12px;
            border-radius: 10px;
        }
    }

    /* Smalle mobilskærme */

    @media (max-width: 400px) {

        .action svg {
            display: none;
        }

        .card-actions {
            gap: 6px;
        }

        .action {
            height: 56px;
            padding: 6px;
            font-size: 11px;
        }
    }
</style>
