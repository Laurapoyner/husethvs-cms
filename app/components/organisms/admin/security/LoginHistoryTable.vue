<script setup>
import { ref } from 'vue'
import AdminEmptyState from '~/components/molecules/AdminEmptyState.vue'
import StatusBadge from '~/components/molecules/StatusBadge.vue'
import LoginHistoryDetails from './LoginHistoryDetails.vue'

const props = defineProps({
    groups: { type: Array, default: () => [] },
    maxHeight: { type: String, default: '430px' }
})
const expandedId = ref(null)

function toggle(id) {
    expandedId.value = expandedId.value === id ? null : id
}
function formatDate(value, short = false) {
    if (!value) return '—'
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return 'Ukendt'
    return new Intl.DateTimeFormat('da-DK', short
        ? { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Copenhagen' }
        : { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Copenhagen' }
    ).format(date)
}
function countryName(code) {
    if (!code || !/^[A-Z]{2}$/.test(code)) return 'Ukendt'
    try { return new Intl.DisplayNames(['da'], { type: 'region' }).of(code) ?? 'Ukendt' }
    catch { return code }
}
function status(group) {
    if (group.status === 'success') return { label: 'Godkendt', variant: 'success' }
    if (group.status === 'blocked') return { label: 'Blokeret', variant: 'danger' }
    return { label: 'Afvist', variant: 'warning' }
}
</script>

<template>
    <div v-if="groups.length" class="history-table" :style="{ '--history-max-height': maxHeight }" role="region" aria-label="Loginhistorik" tabindex="0">
        <table>
            <thead>
                <tr>
                    <th scope="col">IP-adresse</th>
                    <th scope="col">Tidspunkt</th>
                    <th scope="col" class="history-table__number">Forsøg</th>
                    <th scope="col">Status</th>
                    <th scope="col">Land</th>
                    <th scope="col">Detaljer</th>
                </tr>
            </thead>
            <tbody v-for="(group, index) in groups" :key="group.id ?? index">
                <tr>
                    <td class="history-table__mono">{{ group.ip || 'Ukendt' }}</td>
                    <td class="history-table__date">
                        {{ formatDate(group.firstAt) }}
                        <span v-if="group.attempts > 1" class="history-table__muted">– {{ formatDate(group.lastAt, true) }}</span>
                    </td>
                    <td class="history-table__number">{{ group.attempts }}</td>
                    <td><StatusBadge :variant="status(group).variant" :label="status(group).label" /></td>
                    <td>{{ countryName(group.country) }}</td>
                    <td>
                        <button
                            type="button"
                            class="history-table__toggle"
                            :aria-expanded="expandedId === (group.id ?? index)"
                            @click="toggle(group.id ?? index)"
                        >
                            {{ expandedId === (group.id ?? index) ? 'Skjul' : 'Vis' }}
                        </button>
                    </td>
                </tr>
                <tr v-if="expandedId === (group.id ?? index)">
                    <td colspan="6" class="history-table__details"><LoginHistoryDetails :group="group" /></td>
                </tr>
            </tbody>
        </table>
    </div>
    <AdminEmptyState v-else title="Ingen loginforsøg" description="Der er ingen hændelser, der matcher visningen." />
</template>

<style scoped>
.history-table { max-height: var(--history-max-height); overflow: auto; overscroll-behavior: contain; scrollbar-width: thin; border: 1px solid var(--huset-border, #dedbd3); border-radius: 12px; }
.history-table table { width: 100%; min-width: 740px; border-collapse: separate; border-spacing: 0; text-align: left; font-size: 13px; }
.history-table th { position: sticky; top: 0; z-index: 1; background: var(--huset-bg, #f6f4ef); color: var(--huset-text, #191919); white-space: nowrap; }
.history-table :is(th,td) { padding: 12px 14px; border-bottom: 1px solid var(--huset-border, #dedbd3); vertical-align: middle; }
.history-table__number { text-align: center; font-weight: 750; font-variant-numeric: tabular-nums; }
.history-table__mono { font-family: ui-monospace, Consolas, monospace; overflow-wrap: anywhere; font-size: 12px; }
.history-table__date { white-space: nowrap; }
.history-table__muted { color: var(--huset-muted, #72706a); }
.history-table__toggle { padding: 7px 12px; border: 1px solid var(--huset-border, #dedbd3); background: #fff; border-radius: 9px; color: var(--huset-text, #191919); font: inherit; font-size: 12px; font-weight: 700; cursor: pointer; }
.history-table__details { padding: 0 !important; }
.history-table:focus-visible, .history-table__toggle:focus-visible { outline: 2px solid var(--ui-focus, #242321); outline-offset: 2px; }
</style>
