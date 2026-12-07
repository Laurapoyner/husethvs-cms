
<script setup>
    import { computed, ref } from 'vue'

    import LoginStats from '~/components/organisms/admin/security/LoginStats.vue'
    import LoginHistoryTable from '~/components/organisms/admin/security/LoginHistoryTable.vue'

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
    const tableKey = ref(0)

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

    // Tilføjer antal til filterknapperne.
    const filterOptions = computed(() =>
        filters.map(item => ({
            ...item,
            count: filterCounts.value[item.id]
        }))
    )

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

    // Nulstiller åbne detaljer og opdaterer historikken.
    async function refreshHistory() {
        tableKey.value++
        await refresh()
    }

    function selectFilter(value) {
        filter.value = value
        tableKey.value++
    }
</script>

<template>
    <section class="login-history"
             aria-labelledby="login-history-title">

        <!-- Statistik -->
        <LoginStats class="security-summary"
                    :successful="data?.summary?.successfulLast7Days ?? '—'"
                    :failed="data?.summary?.failedLast7Days ?? '—'"
                    :loading="pending"
                    :has-error="Boolean(error)" />

        <!-- Loginhistorik -->
        <MoleculesAdminCard id="loginhistorik"
                            class="history-card">

            <template #header>

                <div class="history-heading">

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

            </template>

            <template #actions>

                <AtomsBaseButton type="button"
                                 variant="secondary"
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

                </AtomsBaseButton>

            </template>

            <!-- Filtrering og søgning -->
            <div class="history-toolbar">

                <MoleculesFilterButtons :model-value="filter"
                                        :options="filterOptions"
                                        label="Filtrer loginforsøg"
                                        @update:model-value="selectFilter" />

                <MoleculesSearchField v-model="search"
                                      class="history-search"
                                      label="Søg efter IP eller maskeret e-mail"
                                      placeholder="Søg IP eller e-mail…" />

            </div>

            <!-- Fejlbesked -->
            <MoleculesAlertMessage v-if="error"
                                   variant="error">

                Loginloggen kunne ikke hentes.
                Prøv at opdatere siden.

            </MoleculesAlertMessage>

            <!-- Indlæsning -->
            <p v-else-if="pending && groups.length === 0"
               class="notice">

                Henter loginhistorik…

            </p>

            <!-- Tom log -->
            <MoleculesAdminEmptyState v-else-if="groups.length === 0"
                                      title="Ingen loginforsøg"
                                      description="Der er endnu ingen registrerede loginforsøg." />

            <!-- Ingen søgeresultater -->
            <MoleculesAdminEmptyState v-else-if="visibleGroups.length === 0"
                                      title="Ingen resultater"
                                      description="Ingen loginforsøg matcher det valgte filter eller søgningen." />

            <!-- Logintabel -->
            <LoginHistoryTable v-else
                               :key="tableKey"
                               :groups="visibleGroups"
                               max-height="430px" />

            <div class="history-footer">

                <span>
                    {{ visibleGroups.length }} af
                    {{ groups.length }} grupper vist
                </span>

                <span>
                    Rul inde i tabellen for flere hændelser
                </span>

            </div>

        </MoleculesAdminCard>

    </section>
</template>

<style scoped>
    .login-history {
        width: 100%;
        min-width: 0;
    }

    .security-summary {
        margin-bottom: 24px;
    }

    .history-card {
        scroll-margin-top: 100px;
        border-color: #e8dfd8;
    }

    /* Overskrift */

    .history-heading h2 {
        margin: 0 0 6px;
        font-size: 21px;
    }

    .history-heading p {
        margin: 0;
        color: var(--huset-muted, #72706a);
        font-size: 13px;
        line-height: 1.5;
    }

    .refresh-button {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        min-height: 43px;
        padding: 10px 15px;
        border: 1px solid #d5c7be;
        border-radius: 11px;
        font-size: 13px;
        font-weight: 750;
    }

        .refresh-button svg {
            width: 18px;
            height: 18px;
            flex-shrink: 0;
        }

    /* Filtrering og søgning */

    .history-toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 14px;
        margin-bottom: 18px;
    }

    .history-search {
        flex: 1;
        min-width: min(220px, 100%);
        max-width: 340px;
    }

    .notice {
        margin: 0;
        padding: 18px;
        color: var(--huset-muted, #72706a);
        font-size: 13px;
    }

    /* Information under tabellen */

    .history-footer {
        display: flex;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 10px;
        padding-top: 13px;
        color: #827a73;
        font-size: 11px;
    }

    @media (max-width: 600px) {
        .history-heading h2 {
            font-size: 19px;
        }

        .history-heading p {
            font-size: 11px;
        }

        .history-search {
            width: 100%;
            max-width: none;
        }
    }
</style>
