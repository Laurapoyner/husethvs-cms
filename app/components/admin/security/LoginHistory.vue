
<script setup>
    import { computed, ref } from 'vue'

    // Serveren grupperer fortsat efter IP og tidsinterval.
    const {
        data,
        pending,
        error,
        refresh
    } = await useFetch('/api/admin/security', {
        default: () => ({
            retentionDays: 30,
            summary: {
                successfulLast7Days: 0,
                failedLast7Days: 0
            },
            groups: []
        })
    })

    const groups = computed(() => data.value?.groups ?? [])

    const filter = ref('all')
    const search = ref('')
    const expandedId = ref(null)

    // Hurtigfiltre.
    const filters = [
        { id: 'all', label: 'Alle' },
        { id: 'success', label: 'Godkendte' },
        { id: 'failed', label: 'Afviste' },
        { id: 'blocked', label: 'Blokerede' }
    ]

    // Antal grupper i hver kategori.
    const filterCounts = computed(() => ({
        all: groups.value.length,

        success: groups.value.filter(
            group => group.status === 'success'
        ).length,

        failed: groups.value.filter(
            group => group.status === 'failed'
        ).length,

        blocked: groups.value.filter(
            group => group.status === 'blocked'
        ).length
    }))

    // Filtrene påvirker kun visningen.
    const visibleGroups = computed(() => {
        const term = search.value.trim().toLowerCase()

        return groups.value.filter(group => {
            if (
                filter.value !== 'all' &&
                group.status !== filter.value
            ) {
                return false
            }

            if (!term) return true

            return [
                group.ip ?? 'ukendt',
                group.country ?? '',
                ...(group.emails ?? []).map(
                    item => item.label ?? ''
                )
            ].some(value =>
                String(value).toLowerCase().includes(term)
            )
        })
    })

    async function refreshHistory() {
        expandedId.value = null
        await refresh()
    }

    function selectFilter(value) {
        filter.value = value
        expandedId.value = null
    }

    function toggleDetails(id) {
        expandedId.value =
            expandedId.value === id ? null : id
    }

    function formatDate(value) {
        if (!value) return '—'

        const date = new Date(value)

        if (Number.isNaN(date.getTime())) {
            return 'Ukendt'
        }

        return new Intl.DateTimeFormat('da-DK', {
            dateStyle: 'medium',
            timeStyle: 'short',
            timeZone: 'Europe/Copenhagen'
        }).format(date)
    }

    function formatTime(value) {
        if (!value) return '—'

        const date = new Date(value)

        if (Number.isNaN(date.getTime())) {
            return 'Ukendt'
        }

        return new Intl.DateTimeFormat('da-DK', {
            hour: '2-digit',
            minute: '2-digit',
            timeZone: 'Europe/Copenhagen'
        }).format(date)
    }

    function countryName(code) {
        if (!code || !/^[A-Z]{2}$/.test(code)) {
            return 'Ukendt'
        }

        try {
            return new Intl.DisplayNames(
                ['da'],
                { type: 'region' }
            ).of(code) ?? 'Ukendt'
        } catch {
            return code
        }
    }

    function statusText(status) {
        if (status === 'success') return 'Godkendt'
        if (status === 'blocked') return 'Blokeret'

        return 'Afvist'
    }
</script>

<template>
    <section class="login-history"
             aria-labelledby="login-history-title">
        <!-- Statistik uden for scrollområdet -->
        <div class="security-summary">
            <article class="summary-card">
                <span class="summary-icon summary-icon--green"
                      aria-hidden="true">
                    ✓
                </span>

                <div>
                    <strong>
                        {{
                            error
                                ? '—'
                                : data?.summary?.successfulLast7Days ?? '—'
                        }}
                    </strong>
                    <span>Godkendte login · 7 dage</span>
                </div>
            </article>

            <article class="summary-card">
                <span class="summary-icon summary-icon--amber"
                      aria-hidden="true">
                    !
                </span>

                <div>
                    <strong>
                        {{
                            error
                                ? '—'
                                : data?.summary?.failedLast7Days ?? '—'
                        }}
                    </strong>
                    <span>Mislykkede forsøg · 7 dage</span>
                </div>
            </article>
        </div>

        <!-- LOGINHISTORIK -->
        <div id="loginhistorik" class="history-card">
            <div class="history-heading">
                <div>
                    <h2 id="login-history-title">
                        Loginhistorik
                    </h2>
                    <p>
                        Samlet efter IP og logininterval ·
                        de seneste 50 grupper ·
                        {{ data?.retentionDays ?? 30 }}
                        dages opbevaring
                    </p>
                </div>

                <button type="button"
                        class="refresh-button"
                        :disabled="pending"
                        @click="refreshHistory">
                    <svg viewBox="0 0 24 24"
                         fill="none"
                         stroke="currentColor"
                         stroke-width="1.8"
                         aria-hidden="true">
                        <path d="M20 7v5h-5M4 17v-5h5" />
                        <path d="M5.5 9A7 7 0 0 1 18 7l2 5M4 12l2 5a7 7 0 0 0 12.5-2" />
                    </svg>
                    {{
                        pending
                            ? 'Opdaterer…'
                            : 'Opdater'
                    }}
                </button>
            </div>

            <!-- HURTIGFILTRE OG SØGNING -->
            <div class="history-toolbar">
                <div class="filter-buttons"
                     role="group"
                     aria-label="Filtrer loginforsøg">
                    <button v-for="item in filters"
                            :key="item.id"
                            type="button"
                            class="filter-button"
                            :class="{
                            'filter-button--active':
                                filter === item.id
                        }"
                            :aria-pressed="filter === item.id"
                            @click="selectFilter(item.id)">
                        {{ item.label }}

                        <span class="filter-count">
                            {{ filterCounts[item.id] }}
                        </span>
                    </button>
                </div>

                <label class="search-field">
                    <svg viewBox="0 0 24 24"
                         fill="none"
                         stroke="currentColor"
                         stroke-width="2"
                         aria-hidden="true">
                        <circle cx="10.8"
                                cy="10.8"
                                r="6.8" />
                        <path d="m16 16 5 5" />
                    </svg>

                    <span class="sr-only">
                        Søg efter IP eller maskeret e-mail
                    </span>

                    <input v-model="search"
                           type="search"
                           placeholder="Søg IP eller e-mail…"
                           autocomplete="off" />
                </label>
            </div>

            <!-- FEJLBESKED -->
            <p v-if="error"
               class="notice notice--error"
               role="alert">
                Loginloggen kunne ikke hentes.
                Prøv at opdatere siden.
            </p>

            <!-- INDLÆSNING -->
            <p v-else-if="pending && groups.length === 0"
               class="notice">
                Henter loginhistorik…
            </p>

            <!-- TOM LOG -->
            <p v-else-if="groups.length === 0"
               class="notice">
                Der er endnu ingen registrerede loginforsøg.
            </p>

            <!-- INTET MATCH -->
            <p v-else-if="visibleGroups.length === 0"
               class="notice">
                Ingen loginforsøg matcher det valgte
                filter eller søgningen.
            </p>

            <!-- SCROLLBAR KUN PÅ TABELLEN -->
            <div v-else
                 class="history-scroll"
                 role="region"
                 aria-label="Loginhistorik med scrollbar"
                 tabindex="0">
                <table>
                    <thead>
                        <tr>
                            <th scope="col">IP-adresse</th>
                            <th scope="col">Tidspunkt</th>
                            <th scope="col"
                                class="number-heading">
                                Forsøg
                            </th>
                            <th scope="col">Status</th>
                            <th scope="col">Land</th>
                            <th scope="col">Detaljer</th>
                        </tr>
                    </thead>

                    <tbody v-for="group in visibleGroups"
                           :key="group.id">
                        <tr>
                            <!-- IP -->
                            <td class="ip-cell">
                                {{ group.ip || 'Ukendt' }}
                            </td>

                            <!-- TIDSPUNKT -->
                            <td class="date-cell">
                                {{ formatDate(group.firstAt) }}

                                <span v-if="group.attempts > 1"
                                      class="date-end">
                                    – {{ formatTime(group.lastAt) }}
                                </span>
                            </td>

                            <!-- ANTAL -->
                            <td class="number-cell">
                                {{ group.attempts }}
                            </td>

                            <!-- STATUS -->
                            <td>
                                <span class="result-pill"
                                      :class="`result-pill--${group.status}`">
                                    <span class="result-dot"
                                          aria-hidden="true"></span>

                                    {{ statusText(group.status) }}
                                </span>
                            </td>

                            <!-- LAND -->
                            <td>
                                {{ countryName(group.country) }}
                            </td>

                            <!-- VIS/SKJUL -->
                            <td>
                                <button type="button"
                                        class="details-button"
                                        :aria-expanded="expandedId === group.id"
                                        :aria-controls="
                                        expandedId === group.id
                                            ? `${group.id}-details`
                                            : undefined
                                    "
                                        @click="toggleDetails(group.id)">
                                    {{
                                        expandedId === group.id
                                            ? 'Skjul'
                                            : 'Vis'
                                    }}

                                    <span aria-hidden="true">
                                        {{
                                            expandedId === group.id
                                                ? '−'
                                                : '+'
                                        }}
                                    </span>
                                </button>
                            </td>
                        </tr>

                        <!-- UDVIDET VISNING -->
                        <tr v-if="expandedId === group.id">
                            <td :id="`${group.id}-details`"
                                colspan="6"
                                class="details-cell">
                                <div class="details-panel">

                                    <!-- TIDSPUNKTER -->
                                    <div class="details-facts">
                                        <div>
                                            <span>Første forsøg</span>

                                            <strong>
                                                {{ formatDate(group.firstAt) }}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Seneste forsøg</span>

                                            <strong>
                                                {{ formatDate(group.lastAt) }}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Afviste</span>
                                            <strong>
                                                {{ group.failures }}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Godkendte</span>
                                            <strong>
                                                {{ group.successes }}
                                            </strong>
                                        </div>
                                    </div>

                                    <!-- MASKEREDE E-MAILS -->
                                    <div class="emails">
                                        <h3>
                                            Forsøgte e-mailadresser
                                        </h3>

                                        <p>
                                            Adresserne er maskeret,
                                            inden de gemmes.
                                        </p>

                                        <ul v-if="group.emails?.length"
                                            class="email-list">
                                            <li v-for="(item, index) in group.emails"
                                                :key="`${item.label}-${index}`">
                                                <code>
                                                    {{ item.label }}
                                                </code>

                                                <span>
                                                    {{ item.attempts }} forsøg
                                                </span>
                                            </li>
                                        </ul>

                                        <p v-else>
                                            Ingen e-mail registreret
                                            for denne hændelse.
                                        </p>
                                    </div>

                                    <!-- BLOKERING -->
                                    <p v-if="group.status === 'blocked'"
                                       class="blocked-note">
                                        Grænsen for mislykkede loginforsøg
                                        blev nået. Efterfølgende afviste
                                        forespørgsler logges ikke enkeltvis.
                                    </p>

                                </div>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <div class="history-footer">
                <span>
                    {{ visibleGroups.length }} af
                    {{ groups.length }} grupper vist
                </span>

                <span>
                    Rul inde i tabellen for flere hændelser
                </span>
            </div>
        </div>
    </section>
</template>

<style scoped>
       .login-history {
           width: 100%;
           min-width: 0;
       }

       /* STATISTIK */
       .security-summary {
           display: grid;
           grid-template-columns: repeat( 2, minmax(0, 1fr) );
           gap: 16px;
           margin-bottom: 24px;
       }

       .summary-card {
           display: flex;
           align-items: center;
           gap: 15px;
           padding: 20px;
           border: 1px solid #e8dfd8;
           border-radius: 18px;
           background: #fff;
       }

       .summary-icon {
           display: grid;
           place-items: center;
           flex-shrink: 0;
           width: 54px;
           height: 54px;
           border-radius: 14px;
           font-size: 25px;
           font-weight: 800;
       }

       .summary-icon--green {
           color: #37714d;
           background: #eef6ec;
       }

       .summary-icon--amber {
           color: #a56b15;
           background: #fff2e3;
       }

       .summary-card > div {
           display: flex;
           flex-direction: column;
           gap: 4px;
       }

       .summary-card strong {
           font-size: 29px;
           line-height: 1;
       }

       .summary-card div span {
           color: #72706a;
           font-size: 13px;
       }

       /* LOGINHISTORIK */
       .history-card {
           border: 1px solid #e8dfd8;
           border-radius: 20px;
           background: #fff;
           box-shadow: 0 4px 16px rgba(49, 37, 28, .04);
           scroll-margin-top: 100px;
       }

       .history-heading {
           display: flex;
           align-items: center;
           justify-content: space-between;
           gap: 16px;
           padding: 22px 22px 16px;
       }

           .history-heading h2 {
               margin: 0 0 6px;
               font-size: 21px;
           }

           .history-heading p {
               margin: 0;
               color: #72706a;
               font-size: 13px;
               line-height: 1.5;
           }

       .refresh-button {
           display: inline-flex;
           align-items: center;
           justify-content: center;
           gap: 8px;
           flex-shrink: 0;
           min-height: 43px;
           padding: 10px 15px;
           border: 1px solid #d5c7be;
           border-radius: 11px;
           background: white;
           color: #302c29;
           font: inherit;
           font-size: 13px;
           font-weight: 750;
           cursor: pointer;
       }

           .refresh-button svg {
               width: 18px;
               height: 18px;
           }

           .refresh-button:hover:not(:disabled) {
               background: #faf6f2;
           }

           .refresh-button:disabled {
               opacity: .6;
               cursor: wait;
           }

       /* FILTER OG SØGNING */
       .history-toolbar {
           display: flex;
           align-items: center;
           justify-content: space-between;
           flex-wrap: wrap;
           gap: 12px;
           padding: 0 22px 18px;
       }

       .filter-buttons {
           display: flex;
           flex-wrap: wrap;
           gap: 7px;
       }

       .filter-button {
           display: inline-flex;
           align-items: center;
           gap: 8px;
           min-height: 39px;
           padding: 8px 12px;
           border: 1px solid #e4d9d0;
           border-radius: 10px;
           background: #faf8f6;
           color: #554f49;
           font: inherit;
           font-size: 12px;
           font-weight: 700;
           cursor: pointer;
       }

           .filter-button:hover {
               background: #f2ebe6;
           }

       .filter-button--active {
           background: #302c29;
           border-color: #302c29;
           color: white;
       }

           .filter-button--active:hover {
               background: #494039;
           }

       .filter-count {
           display: inline-flex;
           align-items: center;
           justify-content: center;
           min-width: 23px;
           height: 22px;
           padding: 0 5px;
           border-radius: 7px;
           background: rgba(0, 0, 0, .07);
           font-size: 11px;
           font-variant-numeric: tabular-nums;
       }

       .filter-button--active .filter-count {
           background: rgba(255, 255, 255, .17);
       }

       .search-field {
           display: flex;
           align-items: center;
           gap: 8px;
           width: min(250px, 100%);
           min-height: 40px;
           padding: 0 11px;
           border: 1px solid #e4d9d0;
           border-radius: 10px;
           background: #fff;
           color: #72706a;
       }

           .search-field svg {
               width: 18px;
               height: 18px;
               flex-shrink: 0;
           }

           .search-field input {
               width: 100%;
               min-width: 0;
               padding: 9px 0;
               border: 0;
               outline: 0;
               background: transparent;
               font: inherit;
               font-size: 13px;
               color: #302c29;
           }

           .search-field:focus-within {
               outline: 2px solid #3475a5;
               outline-offset: 2px;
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

       .notice {
           margin: 0;
           padding: 25px 22px;
           color: #72706a;
           font-size: 13px;
       }

       .notice--error {
           color: #a72c2c;
       }

       /*
    * KUN LOGINLISTEN RULLER
    *
    * Maxhøjde: 430px
    * Tabellens overskrift bliver stående.
    */
       .history-scroll {
           max-height: 430px;
           overflow: auto;
           overscroll-behavior: contain;
           scrollbar-width: thin;
           scrollbar-color: #c9b9af #f6f3f0;
           border-top: 1px solid #ede5df;
           border-bottom: 1px solid #ede5df;
       }

           .history-scroll table {
               width: 100%;
               min-width: 740px;
               border-collapse: separate;
               border-spacing: 0;
               text-align: left;
               font-size: 13px;
           }

           .history-scroll thead th {
               position: sticky;
               top: 0;
               z-index: 1;
               background: #f3ece7;
               color: #473b35;
               font-weight: 800;
               white-space: nowrap;
               border-bottom: 1px solid #e2d6cf;
           }

       th,
       td {
           padding: 13px 15px;
           border-bottom: 1px solid #f0e9e3;
           vertical-align: middle;
       }

       tbody:last-child tr:last-child td {
           border-bottom: 0;
       }

       tbody > tr:first-child:hover td {
           background: #fcfaf8;
       }

       .ip-cell {
           font: 600 12px ui-monospace, SFMono-Regular, Consolas, monospace;
           overflow-wrap: anywhere;
       }

       .date-cell {
           white-space: nowrap;
       }

       .date-end {
           color: #827a73;
       }

       .number-heading,
       .number-cell {
           text-align: center;
       }

       .number-cell {
           font-weight: 850;
           font-variant-numeric: tabular-nums;
       }

       /* STATUS */
       .result-pill {
           display: inline-flex;
           align-items: center;
           gap: 7px;
           padding: 6px 10px;
           border-radius: 999px;
           font-size: 12px;
           font-weight: 750;
           white-space: nowrap;
       }

       .result-dot {
           width: 7px;
           height: 7px;
           border-radius: 50%;
           background: currentColor;
       }

       .result-pill--success {
           color: #326b47;
           background: #eaf5ee;
       }

       .result-pill--failed {
           color: #90600c;
           background: #fff2dd;
       }

       .result-pill--blocked {
           color: #a12c27;
           background: #fce8e7;
       }

       /* VIS/SKJUL */
       .details-button {
           display: inline-flex;
           align-items: center;
           gap: 8px;
           min-height: 35px;
           padding: 7px 12px;
           border: 1px solid #d5c7be;
           border-radius: 9px;
           background: #fff;
           color: #302c29;
           font: inherit;
           font-size: 12px;
           font-weight: 750;
           cursor: pointer;
       }

           .details-button:hover {
               background: #faf6f2;
           }

       /* DETALJER */
       .details-cell {
           padding: 0;
           background: #fcfaf8;
       }

       .details-panel {
           display: grid;
           gap: 18px;
           padding: 20px;
       }

       .details-facts {
           display: grid;
           grid-template-columns: repeat( 4, minmax(0, 1fr) );
           gap: 16px;
       }

           .details-facts > div {
               display: flex;
               flex-direction: column;
               gap: 5px;
           }

           .details-facts span {
               color: #827a73;
               font-size: 12px;
           }

           .details-facts strong {
               font-size: 13px;
           }

       .emails h3 {
           margin: 0 0 5px;
           font-size: 14px;
       }

       .emails p {
           margin: 0 0 10px;
           color: #827a73;
           font-size: 12px;
       }

       .email-list {
           display: grid;
           gap: 7px;
           max-width: 490px;
           margin: 0;
           padding: 0;
           list-style: none;
       }

           .email-list li {
               display: flex;
               align-items: center;
               justify-content: space-between;
               gap: 12px;
               padding: 10px 12px;
               border: 1px solid #ebe1d9;
               border-radius: 9px;
               background: #fff;
           }

           .email-list code {
               overflow-wrap: anywhere;
               font-size: 12px;
           }

           .email-list li span {
               white-space: nowrap;
               font-size: 12px;
               color: #72706a;
           }

       .blocked-note {
           margin: 0;
           color: #8d3e2e;
           font-size: 12px;
           line-height: 1.5;
       }

       /* BUNDLINJE */
       .history-footer {
           display: flex;
           justify-content: space-between;
           gap: 10px;
           flex-wrap: wrap;
           padding: 12px 22px;
           color: #827a73;
           font-size: 11px;
       }

       .login-history button:focus-visible,
       .history-scroll:focus-visible {
           outline: 2px solid #3475a5;
           outline-offset: 2px;
       }

       @media (max-width: 900px) {
           .details-facts {
               grid-template-columns: repeat( 2, minmax(0, 1fr) );
           }
       }

       @media (max-width: 600px) {
           .security-summary {
               gap: 9px;
           }

           .summary-card {
               padding: 12px;
               gap: 9px;
           }

           .summary-icon {
               width: 39px;
               height: 39px;
               font-size: 20px;
           }

           .summary-card strong {
               font-size: 22px;
           }

           .summary-card div span {
               font-size: 11px;
           }

           .history-heading {
               align-items: flex-start;
               padding: 16px;
           }

               .history-heading h2 {
                   font-size: 19px;
               }

               .history-heading p {
                   font-size: 11px;
               }

           .history-toolbar {
               padding: 0 16px 16px;
           }

           .search-field {
               width: 100%;
           }

           .filter-buttons {
               gap: 5px;
           }

           .filter-button {
               padding: 8px 9px;
           }

           .history-scroll {
               max-height: 380px;
           }

           .history-footer {
               padding: 12px 16px;
           }
       }
</style>
