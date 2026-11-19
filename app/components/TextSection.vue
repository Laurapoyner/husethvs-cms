
<script setup>// Modtager overskrift og tekst via props
defineProps({
  title: {
    type: String,
    default: ''
  },
  text: {
    type: String,
    default: ''
  }
})</script>

<template>
    <section class="text-section">
        <h2>{{ title }}</h2>
        <p>{{ text }}</p>
    </section>
</template>

<style scoped>
    .text-section {
        max-width: 900px;
        margin: 0 auto;
        padding: var(--spacing-large);
        text-align: center;
    }
</style>
