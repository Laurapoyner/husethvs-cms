
<script setup>// Fortæller den overordnede komponent, hvad der blev valgt
const emit = defineEmits(['select'])

// Tilgængelige indholdsmoduler
const sectionTypes = [
  { type: 'hero', label: 'Hero' },
  { type: 'imageText', label: 'Billede og tekst' },
  { type: 'text', label: 'Tekst' }
]

function selectSection(type) {
  // Sender den valgte type videre
  emit('select', type)
}</script>

<template>
    <div class="section-selector">
        <h2>Tilføj indholdsmodul</h2>

        <div class="section-options">
            <button v-for="section in sectionTypes"
                    :key="section.type"
                    type="button"
                    @click="selectSection(section.type)">
                {{ section.label }}
            </button>
        </div>
    </div>
</template>

<style scoped>
    .section-selector {
        margin-top: var(--spacing-large);
    }

    .section-options {
        display: flex;
        flex-wrap: wrap;
        gap: var(--spacing-medium);
    }

        .section-options button {
            padding: 12px 20px;
            font: inherit;
            cursor: pointer;
        }
</style>
