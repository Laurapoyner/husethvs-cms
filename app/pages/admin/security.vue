
<script setup>import { computed } from 'vue'

definePageMeta({
    layout: 'admin',
    middleware: 'admin'
})

// Hent sikkerhedsloggen fra det beskyttede API.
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
        events: []
    })
})

const events = computed(() => data.value?.events ?? [])

// Vis dansk dato og tidspunkt.
function formatDate(value) {
    if (!value) return '—'

    return new Intl.DateTimeFormat('da-DK', {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: 'Europe/Copenhagen'
    }).format(new Date(value))
}

// Konvertér eventuel landekode til dansk landenavn.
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
}</script>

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
                    @click="refresh()">
                {{ pending ? 'Opdaterer...' : 'Opdater' }}
            </button>
        </header>

        <!-- OVERBLIK -->
        <div class="security-summary">

            <article class="summary-card">
                <span class="summary-icon summary-icon--green"
                      aria-hidden="true">
                    ✓
                </span>

                <div>
                    <strong>
                        {{
                            data?.summary?.successfulLast7Days ?? '—'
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
                            data?.summary?.failedLast7Days ?? '—'
                        }}
                    </strong>
                    <span>Mislykkede forsøg · 7 dage</span>
                </div>
            </article>
        </div>

        <!-- LOGINHISTORIK -->
        <section class="activity-card"
                 aria-labelledby="activity-heading">
            <div class="activity-heading">
                <h2 id="activity-heading">
                    Loginhistorik
                </h2>

                <p>
                    De seneste 50 hændelser. Logs slettes
                    automatisk efter 30 dage.
                </p>
            </div>

            <!-- FEJL -->
            <div v-if="error"
                 class="notice notice--error"
                 role="alert">
                Kunne ikke hente loginhistorikken.
                Prøv at opdatere siden.
            </div>

            <!-- INDLÆSNING -->
            <p v-else-if="pending && events.length === 0"
               class="notice">
                Henter loginhistorik...
            </p>

            <!-- INGEN HISTORIK -->
            <p v-else-if="events.length === 0"
               class="notice">
                Der er endnu ingen registrerede loginforsøg.
            </p>

            <!-- HISTORIKTABEL -->
            <div v-else class="table-scroll">
                <table>
                    <thead>
                        <tr>
                            <th scope="col">Tidspunkt</th>
                            <th scope="col">Resultat</th>
                            <th scope="col">IP-adresse</th>
                            <th scope="col">Anslået land</th>
                        </tr>
                    </thead>

                    <tbody>
                        <tr v-for="entry in events"
                            :key="entry.id">
                            <td>
                                {{ formatDate(entry.createdAt) }}
                            </td>

                            <td>
                                <span :class="[
                                        'result-pill',
                                        entry.result === 'success'
                                            ? 'result-pill--success'
                                            : 'result-pill--failed'
                                    ]">
                                    {{
                                        entry.result === 'success'
                                            ? 'Godkendt'
                                            : entry.blocked
                                                ? '5. forsøg – blokeret'
                                                : 'Afvist'
                                    }}
                                </span>
                            </td>

                            <td class="ip-cell">
                                {{ entry.ip || 'Ukendt' }}
                            </td>

                            <td>
                                {{ countryName(entry.country) }}
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </section>

        <!-- PRIVATLIV -->
        <p class="security-note">
            IP-adresser bruges kun til loginsikkerhed.
            Lokationen er et skøn ud fra netværksoplysninger
            og kan mangle eller være forkert, eksempelvis
            ved brug af VPN. Indtastede adgangskoder gemmes
            aldrig i historikken.
        </p>

        <NuxtLink to="/admin"
                  class="back-link">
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

    /* OVERSKRIFT */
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

    /* STATISTIK */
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

    /* LOGINHISTORIK */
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
    }

    th,
    td {
        padding: 13px 12px;
        border-bottom: 1px solid #eee6df;
        vertical-align: middle;
    }

    tr:last-child td {
        border-bottom: 0;
    }

    .ip-cell {
        font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
        overflow-wrap: anywhere;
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

    /* BESKEDER */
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

    /* MOBIL */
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
    }
</style>
