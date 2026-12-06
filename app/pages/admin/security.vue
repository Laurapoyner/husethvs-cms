
<script setup>
    import { computed, ref } from 'vue'

    definePageMeta({
        layout: 'admin',
        middleware: 'admin'
    })

    // Den eksisterende sikkerheds-API leverer nu grupper pr. IP.
    const {
        data,
        pending,
        error,
        refresh
    } = await useFetch('/api/admin/security', {
        default: () => ({
            retentionDays: 30,
            summary: {
                failedLast7Days: 0,
                successfulLast7Days: 0
            },
            groups: []
        })
    })

    const groups = computed(() => data.value?.groups ?? [])
    const expandedId = ref(null)

    async function refreshHistory() {
        expandedId.value = null
        await refresh()
    }

    // Åbn og luk detaljer for én IP/ét tidsinterval.
    function toggleDetails(id) {
        expandedId.value = expandedId.value === id ? null : id
    }

    // Dansk dato og klokkeslæt.
    function formatDate(value) {
        if (!value) return '—'

        const date = new Date(value)
        if (Number.isNaN(date.getTime())) return 'Ukendt'

        return new Intl.DateTimeFormat('da-DK', {
            dateStyle: 'medium',
            timeStyle: 'short',
            timeZone: 'Europe/Copenhagen'
        }).format(date)
    }

    function formatTime(value) {
        if (!value) return '—'

        const date = new Date(value)
        if (Number.isNaN(date.getTime())) return 'Ukendt'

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
    <section class="security-page">

        <!-- OVERSKRIFT -->
        <header class="security-intro">
            <div>
                <h1>Sikkerhed</h1>
                <p>
                    Se loginaktivitet og forsøg på
                    uautoriseret adgang.
                </p>
            </div>

            <button type="button"
                    class="refresh-button"
                    :disabled="pending"
                    @click="refreshHistory">
                {{ pending ? 'Opdaterer...' : 'Opdater' }}
            </button>
        </header>

        <!-- OVERBLIK: SAMME TO KORT SOM FØR -->
        <div class="security-summary">
            <article class="summary-card">
                <span class="summary-icon summary-icon--green"
                      aria-hidden="true">
                    ✓
                </span>

                <div>
                    <strong>
                        {{ error ? '—' : data?.summary?.successfulLast7Days ?? '—' }}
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
                        {{ error ? '—' : data?.summary?.failedLast7Days ?? '—' }}
                    </strong>
                    <span>Mislykkede forsøg · 7 dage</span>
                </div>
            </article>
        </div>

        <!-- LOGINHISTORIK -->
        <section class="activity-card"
                 aria-labelledby="activity-heading">
            <div class="activity-heading">
                <h2 id="activity-heading">Loginhistorik</h2>
                <p>
                    De seneste 50 grupper, samlet efter IP-adresse
                    og logininterval. Logs slettes automatisk efter
                    30 dage.
                </p>
            </div>

            <p v-if="error"
               class="notice notice--error"
               role="alert">
                Kunne ikke hente loginhistorikken.
                Prøv at opdatere siden.
            </p>

            <p v-else-if="pending && groups.length === 0"
               class="notice">
                Henter loginhistorik...
            </p>

            <p v-else-if="groups.length === 0"
               class="notice">
                Der er endnu ingen registrerede loginforsøg.
            </p>

            <div v-else class="table-scroll">
                <table>
                    <thead>
                        <tr>
                            <th scope="col">IP-adresse</th>
                            <th scope="col">Tidsinterval</th>
                            <th scope="col">Forsøg</th>
                            <th scope="col">Resultat</th>
                            <th scope="col">Anslået land</th>
                            <th scope="col">Detaljer</th>
                        </tr>
                    </thead>

                    <tbody v-for="group in groups"
                           :key="group.id">
                        <tr>
                            <td class="ip-cell">
                                {{ group.ip || 'Ukendt' }}
                            </td>

                            <td>
                                <span class="date-range">
                                    {{ formatDate(group.firstAt) }}
                                    <span v-if="group.attempts > 1"
                                          class="date-range-end">
                                        – {{ formatTime(group.lastAt) }}
                                    </span>
                                </span>
                            </td>

                            <td class="attempts-cell">
                                {{ group.attempts }}
                            </td>

                            <td>
                                <span class="result-pill"
                                      :class="`result-pill--${group.status}`">
                                    {{ statusText(group.status) }}
                                </span>
                            </td>

                            <td>
                                {{ countryName(group.country) }}
                            </td>

                            <td>
                                <button type="button"
                                        class="details-button"
                                        :aria-expanded="expandedId === group.id"
                                        :aria-controls="expandedId === group.id ? `${group.id}-details` : undefined"
                                        @click="toggleDetails(group.id)">
                                    {{ expandedId === group.id ? 'Skjul' : 'Vis' }}
                                    <span aria-hidden="true">
                                        {{ expandedId === group.id ? '−' : '+' }}
                                    </span>
                                </button>
                            </td>
                        </tr>

                        <!-- Samlede e-mails for denne IP og periode. -->
                        <tr v-if="expandedId === group.id">
                            <td :id="`${group.id}-details`"
                                colspan="6"
                                class="details-cell">
                                <div class="details-panel">
                                    <div class="details-facts">
                                        <div>
                                            <span>Første forsøg</span>
                                            <strong>{{ formatDate(group.firstAt) }}</strong>
                                        </div>
                                        <div>
                                            <span>Seneste forsøg</span>
                                            <strong>{{ formatDate(group.lastAt) }}</strong>
                                        </div>
                                        <div>
                                            <span>Afviste forsøg</span>
                                            <strong>{{ group.failures }}</strong>
                                        </div>
                                        <div>
                                            <span>Godkendte login</span>
                                            <strong>{{ group.successes }}</strong>
                                        </div>
                                    </div>

                                    <div class="email-section">
                                        <h3>Forsøgte e-mailadresser</h3>
                                        <p>
                                            E-mailadresserne maskeres, inden
                                            de gemmes i sikkerhedsloggen.
                                        </p>

                                        <ul class="email-list">
                                            <li v-for="(item, index) in group.emails"
                                                :key="`${item.label}-${index}`">
                                                <code>{{ item.label }}</code>
                                                <span>
                                                    {{ item.attempts }} forsøg
                                                </span>
                                            </li>
                                        </ul>
                                    </div>

                                    <p v-if="group.status === 'blocked'"
                                       class="limit-note">
                                        IP-adressen nåede grænsen på fem
                                        mislykkede forsøg. Efterfølgende
                                        blokerede forespørgsler registreres
                                        ikke enkeltvis i loginhistorikken.
                                    </p>
                                </div>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </section>

        <!-- PRIVATLIV -->
        <p class="security-note">
            IP-adresser bruges til loginsikkerhed.
            Den anslåede lokation kan mangle eller være forkert,
            eksempelvis ved brug af VPN. Kun maskerede
            e-mailadresser gemmes i loginhistorikken.
            Indtastede adgangskoder gemmes aldrig.
            Ældre hændelser kan mangle e-mailoplysninger.
        </p>

        <NuxtLink to="/admin" class="back-link">
            ← Tilbage til Dashboard
        </NuxtLink>
    </section>
</template>

<style scoped>
    .security-page {
        width: 100%;
        max-width: 1440px;
        margin: 0 auto;
        padding: 18px 0 44px;
        color: #242321;
    }

    /* Overskrift */
    .security-intro {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 16px;
        margin-bottom: 26px;
    }

        .security-intro h1 {
            margin: 0 0 9px;
            font-size: clamp(30px, 3.4vw, 44px);
            line-height: 1.15;
            font-weight: 850;
            letter-spacing: -.04em;
        }

        .security-intro p {
            margin: 0;
            color: #72706a;
            font-size: 15px;
        }

    .refresh-button {
        min-height: 44px;
        padding: 10px 18px;
        border: 1px solid #d5c7be;
        border-radius: 12px;
        background: white;
        color: #302c29;
        font: inherit;
        font-weight: 700;
        cursor: pointer;
    }

        .refresh-button:disabled {
            opacity: .6;
            cursor: wait;
        }

    /* Statistik */
    .security-summary {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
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
        background: white;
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
        font-size: 13px;
        color: #72706a;
    }

    /* Logintabel */
    .activity-card {
        overflow: hidden;
        padding: 22px;
        border: 1px solid #e8dfd8;
        border-radius: 20px;
        background: white;
        box-shadow: 0 4px 16px rgba(49, 37, 28, .04);
    }

    .activity-heading h2 {
        margin: 0 0 7px;
        font-size: 21px;
    }

    .activity-heading p {
        margin: 0 0 18px;
        color: #72706a;
        font-size: 13px;
        line-height: 1.5;
    }

    .table-scroll {
        overflow-x: auto;
    }

    table {
        width: 100%;
        border-collapse: collapse;
        text-align: left;
        font-size: 13px;
    }

    th {
        background: #f3ece7;
        color: #473b35;
        font-weight: 800;
        white-space: nowrap;
    }

    th,
    td {
        padding: 13px 12px;
        border-bottom: 1px solid #eee6df;
        vertical-align: middle;
    }

    .ip-cell {
        font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
        overflow-wrap: anywhere;
    }

    .date-range {
        white-space: nowrap;
    }

    .date-range-end {
        color: #72706a;
    }

    .attempts-cell {
        font-weight: 800;
        text-align: center;
        font-variant-numeric: tabular-nums;
    }

    .result-pill {
        display: inline-flex;
        align-items: center;
        padding: 6px 10px;
        border-radius: 999px;
        font-weight: 700;
        white-space: nowrap;
    }

    .result-pill--success {
        background: #eef6ec;
        color: #37714d;
    }

    .result-pill--failed {
        background: #fff2e3;
        color: #935d12;
    }

    .result-pill--blocked {
        background: #fce8e7;
        color: #a12c27;
    }

    .details-button {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        min-height: 36px;
        padding: 7px 10px;
        border: 1px solid #d5c7be;
        border-radius: 8px;
        background: #fff;
        color: #302c29;
        font: inherit;
        font-weight: 700;
        cursor: pointer;
    }

        .details-button:hover {
            background: #faf6f2;
        }

    .details-cell {
        padding: 0;
        background: #fcfaf8;
    }

    .details-panel {
        display: grid;
        gap: 16px;
        padding: 20px;
    }

    .details-facts {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 16px;
    }

        .details-facts > div {
            display: flex;
            flex-direction: column;
            gap: 5px;
        }

        .details-facts span {
            color: #72706a;
            font-size: 12px;
        }

        .details-facts strong {
            font-size: 13px;
        }

    .email-section h3 {
        margin: 0 0 6px;
        font-size: 14px;
    }

    .email-section p {
        margin: 0 0 10px;
        color: #72706a;
        font-size: 12px;
    }

    .email-list {
        display: grid;
        gap: 8px;
        max-width: 480px;
        margin: 0;
        padding: 0;
        list-style: none;
    }

        .email-list li {
            display: flex;
            justify-content: space-between;
            gap: 12px;
            padding: 9px 12px;
            border: 1px solid #e8dfd8;
            border-radius: 8px;
            background: #fff;
        }

        .email-list code {
            overflow-wrap: anywhere;
            font-size: 12px;
        }

        .email-list li span {
            white-space: nowrap;
            color: #72706a;
            font-size: 12px;
        }

    .limit-note {
        margin: 0;
        color: #8d3e2e;
        font-size: 12px;
        line-height: 1.5;
    }

    /* Beskeder */
    .notice {
        padding: 16px;
        color: #72706a;
    }

    .notice--error {
        color: #a72c2c;
        background: #fff9f8;
        border-radius: 12px;
    }

    .security-note {
        margin: 18px 0;
        font-size: 13px;
        line-height: 1.6;
        color: #72706a;
    }

    .back-link {
        color: #302c29;
        font-size: 13px;
        font-weight: 750;
        text-decoration: none;
    }

        .back-link:hover {
            text-decoration: underline;
        }

    .security-page :is(a, button):focus-visible {
        outline: 2px solid #302c29;
        outline-offset: 3px;
    }

    /* Tablet */
    @media (max-width: 900px) {
        .details-facts {
            grid-template-columns: repeat(2, minmax(0, 1fr));
        }
    }

    /* Mobil */
    @media (max-width: 600px) {
        .security-page {
            padding: 8px 0 28px;
        }

        .security-intro h1 {
            font-size: 30px;
        }

        .security-intro p {
            font-size: 13px;
        }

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

        .activity-card {
            padding: 12px;
        }

        th,
        td {
            padding: 11px 9px;
        }

        .details-panel {
            padding: 14px;
        }
    }
</style>
