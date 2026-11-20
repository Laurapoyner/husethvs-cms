
<script setup>// Modtager åbningstider fra den overordnede komponent
defineProps({
  hours: {
    type: Array,
    default: () => []
  }
})</script>

<template>
    <section class="opening-hours">
        <h2>Åbningstider</h2>

        <ul>
            <!-- Gennemløber butikkens åbningstider -->
            <li v-for="day in hours" :key="day.name">
                <span>{{ day.name }}</span>
                <span>{{ day.time }}</span>
            </li>
        </ul>
    </section>
</template>

<style scoped>
    .opening-hours {
        margin-top: var(--spacing-large);
    }

        .opening-hours ul {
            list-style: none;
            padding: 0;
        }

        .opening-hours li {
            display: flex;
            justify-content: space-between;
            gap: var(--spacing-medium);
            padding: var(--spacing-small) 0;
            border-bottom: 1px solid #ddd;
        }
</style>
