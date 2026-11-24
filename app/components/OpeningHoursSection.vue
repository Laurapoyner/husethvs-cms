<script setup>
// Visningskomponent: samme indhold bruges i preview og på hjemmesiden.
const props = defineProps({
    title: { type: String, default: 'Åbningstider' },
    text: { type: String, default: '' },
    hours: { type: Array, default: () => [] }
})

function timeLabel(day) {
    if (day.closed) return 'Lukket'
    if (!day.open || !day.close) return 'Tidspunkt mangler'
    return `${day.open}–${day.close}`
}
</script>

<template>
    <section class="opening-hours-section">
        <div class="hours-inner">
            <h2>{{ title || 'Åbningstider' }}</h2>
            <p v-if="text" class="description">{{ text }}</p>
            <ul class="hours-list">
                <li v-for="day in hours" :key="day.name">
                    <span>{{ day.name }}</span>
                    <span>{{ timeLabel(day) }}</span>
                </li>
            </ul>
        </div>
    </section>
</template>

<style scoped>
.opening-hours-section { padding: 48px 24px; background: #f8f8f6; color: #252525; }
.hours-inner { max-width: 620px; margin: auto; }
h2 { margin: 0 0 12px; text-align: center; }
.description { margin: 0 0 24px; text-align: center; white-space: pre-line; }
.hours-list { padding: 0; margin: 24px 0 0; list-style: none; }
.hours-list li { display: flex; justify-content: space-between; gap: 16px; padding: 12px 0; border-bottom: 1px solid #d9d9d6; }
.hours-list li span:last-child { white-space: nowrap; }
</style>
