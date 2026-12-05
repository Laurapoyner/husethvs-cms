
<script setup>
    import { computed } from 'vue'

    definePageMeta({
        layout: 'admin',
        middleware: 'admin'
    })

    // Hent statistik fra MongoDB via dashboard-API'et.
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

    // Vis en streg, hvis et tal endnu ikke er hentet.
    function numberOrDash(value) {
        return typeof value === 'number' ? value : '—'
    }

    // Omregn antal udfyldte felter til procent.
    function percentage(filled, total) {
        if (!total || typeof filled !== 'number') {
            return 0
        }

        return Math.max(
            0,
            Math.min(100, Math.round((filled / total) * 100))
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

    // Alle hovedområder bruger de samme emnefarver
    // som statistikken ovenfor.
    const cards = [
        {
            id: 'pages',
            title: 'Sider og indhold',
            description:
                'Opret en ny side, eller fortsæt med at redigere en eksisterende.',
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
        }
    ]
</script>

<template>
    <section class="dashboard">

        <!-- VELKOMST -->
        <header class="dashboard-intro">
            <div>
                <h1>Dashboard</h1>

                <p>
                    Velkommen til HUSET CMS. Her får du
                    et hurtigt overblik og nem adgang til
                    at administrere din hjemmeside.
                </p>
            </div>

            <!-- Dekorativ illustration -->
            <svg class="leaf"
                 viewBox="0 0 170 130"
                 fill="none"
                 aria-hidden="true">
                <path d="M77 130C84 91 113 53 157 12"
                      stroke="#d5b9a6"
                      stroke-width="2" />
                <path d="M106 78C80 50 91 26 116 10C129 37 128 59 106 78Z"
                      fill="#ebdbcf" />
                <path d="M130 42C128 18 143 5 167 2C165 25 153 38 130 42Z"
                      fill="#ebdbcf" />
                <path d="M86 111C60 85 34 88 13 103C37 124 64 129 86 111Z"
                      fill="#ebdbcf" />
            </svg>
        </header>

        <!-- OVERBLIK -->
        <section class="overview"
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

                <!-- SIDER: TERRACOTTA -->
                <article class="stat topic-pages">
                    <div class="stat-top">
                        <span class="stat-icon">
                            <svg viewBox="0 0 24 24"
                                 fill="none"
                                 stroke="currentColor"
                                 stroke-width="1.8"
                                 aria-hidden="true">
                                <path d="M6 3h8l5 5v13H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
                                <path d="M14 3v6h5" />
                            </svg>
                        </span>

                        <h3>Sider</h3>
                    </div>

                    <div class="page-counts">
                        <div>
                            <strong>
                                {{
                                    numberOrDash(
                                        pageStats?.published
                                    )
                                }}
                            </strong>

                            <span>Publiceret</span>
                        </div>

                        <span class="counts-divider"
                              aria-hidden="true"></span>

                        <div>
                            <strong>
                                {{
                                    numberOrDash(
                                        pageStats?.drafts
                                    )
                                }}
                            </strong>

                            <span>Kladder</span>
                        </div>
                    </div>

                    <NuxtLink to="/admin/pages"
                              class="stat-link">
                        Administrer sider
                        <span aria-hidden="true">→</span>
                    </NuxtLink>
                </article>

                <!-- SEO: BLÅ -->
                <article class="stat topic-seo">
                    <div class="stat-top">
                        <span class="stat-icon">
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
                        </span>

                        <h3>SEO på sider</h3>
                    </div>

                    <div class="metric-line">
                        <strong>
                            {{
                                numberOrDash(seoStats?.filled)
                            }}/{{
                                numberOrDash(seoStats?.total)
                            }}
                        </strong>

                        <span>felter udfyldt</span>
                    </div>

                    <!-- Bruger SEO-temaets blå farve -->
                    <div class="progress"
                         role="progressbar"
                         aria-label="Udfyldte SEO-felter"
                         :aria-valuenow="seoPercent"
                         aria-valuemin="0"
                         aria-valuemax="100">
                        <span class="progress-fill"
                              :style="{
                                width: `${seoPercent}%`
                            }"></span>
                    </div>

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

                    <NuxtLink to="/admin/pages"
                              class="stat-link">
                        Gå til sidernes SEO
                        <span aria-hidden="true">→</span>
                    </NuxtLink>
                </article>

                <!-- BILLEDER: LILLA -->
                <article class="stat topic-media">
                    <div class="stat-top">
                        <span class="stat-icon">
                            <svg viewBox="0 0 24 24"
                                 fill="none"
                                 stroke="currentColor"
                                 stroke-width="1.8"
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

                        <h3>Billedoplysninger</h3>
                    </div>

                    <!-- ALT-TEKSTER -->
                    <div class="image-metric">
                        <div class="image-metric-heading">
                            <span>ALT-tekster</span>

                            <strong>
                                {{
                                    numberOrDash(
                                        imageStats?.altFilled
                                    )
                                }}/{{
                                    numberOrDash(
                                        imageStats?.total
                                    )
                                }}
                            </strong>
                        </div>

                        <div class="progress"
                             role="progressbar"
                             aria-label="Billeder med standard-ALT-tekst"
                             :aria-valuenow="altPercent"
                             aria-valuemin="0"
                             aria-valuemax="100">
                            <span class="progress-fill"
                                  :style="{
                                    width: `${altPercent}%`
                                }"></span>
                        </div>
                    </div>

                    <!-- BESKRIVELSER -->
                    <div class="image-metric">
                        <div class="image-metric-heading">
                            <span>Beskrivelser</span>

                            <strong>
                                {{
                                    numberOrDash(
                                        imageStats?.descriptionFilled
                                    )
                                }}/{{
                                    numberOrDash(
                                        imageStats?.total
                                    )
                                }}
                            </strong>
                        </div>

                        <div class="progress"
                             role="progressbar"
                             aria-label="Billeder med beskrivelse"
                             :aria-valuenow="descriptionPercent"
                             aria-valuemin="0"
                             aria-valuemax="100">
                            <span class="progress-fill"
                                  :style="{
                                    width: `${descriptionPercent}%`
                                }"></span>
                        </div>
                    </div>

                    <NuxtLink to="/admin/images"
                              class="stat-link">
                        Åbn mediebibliotek
                        <span aria-hidden="true">→</span>
                    </NuxtLink>
                </article>
            </div>

            <div v-if="error"
                 class="error-message"
                 role="alert">
                Oversigtstallene kunne ikke hentes.

                <button type="button"
                        @click="refresh()">
                    Prøv igen
                </button>
            </div>
        </section>

        <!-- FIRE HOVEDKORT -->
        <div class="card-grid">
            <article v-for="card in cards"
                     :key="card.id"
                     class="feature-card"
                     :class="`topic-${card.id}`">
                <div class="card-main">
                    <!-- Samme emnefarve som ovenfor -->
                    <div class="card-icon">
                        <svg viewBox="0 0 24 24"
                             fill="none"
                             stroke="currentColor"
                             stroke-width="1.8"
                             stroke-linecap="round"
                             stroke-linejoin="round"
                             aria-hidden="true">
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
                            <template v-else>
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
                        </svg>
                    </div>

                    <div class="card-copy">
                        <h2>{{ card.title }}</h2>
                        <p>{{ card.description }}</p>
                    </div>
                </div>

                <div class="card-actions">
                    <!-- Primær handling -->
                    <NuxtLink :to="card.main.to"
                              class="action action--primary">
                        {{ card.main.label }}

                        <svg viewBox="0 0 24 24"
                             fill="none"
                             stroke="currentColor"
                             stroke-width="2"
                             aria-hidden="true">
                            <path d="M5 12h14m-6-6 6 6-6 6" />
                        </svg>
                    </NuxtLink>

                    <!-- Sekundær handling -->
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
            </article>
        </div>
    </section>
</template>

<style scoped>
        /* ========================================
       DASHBOARD
    ======================================== */

        .dashboard {
            max-width: 1440px;
            margin: 0 auto;
            padding: 18px 0 44px;
            color: var(--huset-text, #191919);
        }

        /* ========================================
       GENNEMGÅENDE EMNEFARVER
       Brug samme klasse til statistik og kort.
    ======================================== */

        /* Sider = terracotta */
        .topic-pages {
            --topic-color: #884d39;
            --topic-soft: #fbeeea;
        }

        /* Mediebibliotek = lilla */
        .topic-media {
            --topic-color: #765bad;
            --topic-soft: #f1ecf9;
        }

        /* Indstillinger = grøn */
        .topic-settings {
            --topic-color: #37714d;
            --topic-soft: #eef6ec;
        }

        /* SEO = blå */
        .topic-seo {
            --topic-color: #3475a5;
            --topic-soft: #edf4fb;
        }

        /* ========================================
       VELKOMST
    ======================================== */

        .dashboard-intro {
            position: relative;
            display: flex;
            align-items: center;
            min-height: 132px;
            margin-bottom: 20px;
            overflow: hidden;
        }

            .dashboard-intro > div {
                position: relative;
                z-index: 1;
            }

            .dashboard-intro h1 {
                margin: 0 0 10px;
                font-size: clamp(32px, 3.4vw, 46px);
                line-height: 1.15;
                letter-spacing: -.04em;
                font-weight: 850;
            }

            .dashboard-intro p {
                max-width: 820px;
                margin: 0;
                font-size: 15px;
                color: var(--huset-muted, #72706a);
            }

        .leaf {
            position: absolute;
            top: -12px;
            right: 12px;
            width: 185px;
            height: 145px;
            opacity: .8;
            pointer-events: none;
        }

        /* ========================================
       OVERBLIK
    ======================================== */

        .overview {
            padding: clamp(16px, 2vw, 24px);
            margin-bottom: 28px;
            background: rgba(255, 255, 255, .8);
            border: 1px solid #e8dfd8;
            border-radius: 22px;
            box-shadow: 0 4px 16px rgba(49, 37, 28, .04);
        }

        .overview-heading {
            display: flex;
            align-items: center;
            justify-content: space-between;
            flex-wrap: wrap;
            gap: 16px;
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
            }

            .visit-link:hover {
                background: #faf6f2;
            }

        /* ========================================
       STATISTIKKORT
    ======================================== */

        .stats {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 16px;
        }

        .stat {
            display: flex;
            flex-direction: column;
            gap: 12px;
            min-width: 0;
            min-height: 212px;
            padding: 18px;
            border: 1px solid #e9e1d9;
            border-radius: 17px;
            background: #fff;
        }

        .stat-top {
            display: flex;
            align-items: center;
            gap: 12px;
        }

            .stat-top h3 {
                margin: 0;
                font-size: 16px;
                font-weight: 800;
            }

        /* Samme farver bruges til alle emneikoner */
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

        /* SIDER */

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
                font-size: 12px;
                color: #625e5a;
            }

        .counts-divider {
            height: 40px;
            width: 1px;
            background: #ece5df;
        }

        /* SEO */

        .metric-line {
            display: flex;
            align-items: baseline;
            gap: 9px;
            flex-wrap: wrap;
        }

        .progress {
            width: 100%;
            height: 8px;
            overflow: hidden;
            border-radius: 50px;
            background: #eeeae6;
        }

        /*
     * Fremgangsbjælken får automatisk
     * samme farve som sit område:
     * SEO = blå, billeder = lilla.
     */
        .progress-fill {
            display: block;
            height: 100%;
            border-radius: inherit;
            background: var(--topic-color);
            transition: width .2s ease;
        }

        .stat-note {
            margin: -5px 0 0;
            color: #756d66;
            font-size: 11px;
            line-height: 1.4;
        }

        .stat-link {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            align-self: flex-start;
            margin-top: auto;
            color: var(--topic-color);
            font-size: 12px;
            font-weight: 750;
            text-decoration: none;
        }

            .stat-link:hover {
                text-decoration: underline;
            }

        /* BILLEDOPLYSNINGER */

        .image-metric {
            display: flex;
            flex-direction: column;
            gap: 6px;
        }

        .image-metric-heading {
            display: flex;
            justify-content: space-between;
            gap: 10px;
            font-size: 12px;
        }

            .image-metric-heading strong {
                font-size: 12px;
                font-weight: 800;
                white-space: nowrap;
            }

        /* FEJLBESKED */

        .error-message {
            margin: 12px 0 0;
            color: #9b3d35;
            font-size: 13px;
        }

            .error-message button {
                margin-left: 8px;
                border: 0;
                background: transparent;
                color: inherit;
                font: inherit;
                font-weight: 800;
                text-decoration: underline;
                cursor: pointer;
            }

        /* ========================================
       FIRE HOVEDKORT
    ======================================== */

        .card-grid {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 22px;
        }

        .feature-card {
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            gap: 28px;
            min-height: 248px;
            padding: 29px;
            border: 1px solid #e8dfd8;
            border-radius: 22px;
            background: #fff;
            box-shadow: 0 5px 16px rgba(49, 37, 28, .055);
        }

        .card-main {
            display: flex;
            align-items: flex-start;
            gap: 21px;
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

            .card-copy h2 {
                margin: 2px 0 9px;
                font-size: clamp(19px, 2vw, 25px);
                line-height: 1.24;
                font-weight: 800;
            }

            .card-copy p {
                margin: 0;
                color: #68635f;
                font-size: 14px;
                line-height: 1.6;
            }

        /* ========================================
       KNAPPER
    ======================================== */

        .card-actions {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 12px;
        }

        .action {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 10px;
            min-height: 47px;
            padding: 11px 17px;
            border-radius: 12px;
            font-size: 13px;
            line-height: 1.35;
            font-weight: 750;
            text-align: center;
            text-decoration: none;
        }

            .action svg {
                width: 17px;
                height: 17px;
                flex-shrink: 0;
            }

        /* Alle primære knapper er mørke */
        .action--primary {
            color: #fff;
            background: #302c29;
            border: 1px solid #302c29;
        }

            .action--primary:hover {
                color: #fff;
                background: #494039;
            }

        /* Alle sekundære knapper er lyse */
        .action--secondary {
            color: #292522;
            background: #fff;
            border: 1px solid #d5c7be;
        }

            .action--secondary:hover {
                color: #292522;
                background: #faf6f2;
            }

        .dashboard :is(a, button):focus-visible {
            outline: 2px solid #302c29;
            outline-offset: 3px;
        }

        /* ========================================
       RESPONSIVT DESIGN
    ======================================== */

        @media (max-width: 1000px) {
            .stats {
                grid-template-columns: 1fr;
            }

            .stat {
                min-height: 0;
            }
        }

        @media (max-width: 850px) {
            .card-grid {
                grid-template-columns: 1fr;
            }

            .feature-card {
                min-height: 210px;
            }
        }

        @media (max-width: 600px) {
            .dashboard {
                padding: 0 0 28px;
            }

            .dashboard-intro {
                min-height: 115px;
            }

            .leaf {
                width: 125px;
                opacity: .35;
            }

            .overview {
                padding: 15px;
                margin-bottom: 18px;
            }

            .overview-heading {
                align-items: flex-start;
            }

            .stat {
                padding: 15px;
            }

            .card-grid {
                gap: 15px;
            }

            .feature-card {
                padding: 19px;
                gap: 23px;
            }

            .card-main {
                gap: 14px;
            }

            .card-icon {
                width: 55px;
                height: 55px;
            }

                .card-icon svg {
                    width: 27px;
                    height: 27px;
                }

            .card-copy h2 {
                font-size: 19px;
            }

            .card-copy p {
                font-size: 13px;
            }

            .card-actions {
                flex-direction: column;
                align-items: stretch;
            }

            .action {
                width: 100%;
            }
        }

        @media (prefers-reduced-motion: reduce) {
            .progress-fill {
                transition: none;
            }
        }
</style>
