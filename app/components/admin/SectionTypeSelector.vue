<script setup>
// Sender den valgte type til sideeditoren
const emit = defineEmits(['select'])
const sectionTypes = [
    { type: 'hero', label: 'Hero' },
    { type: 'imageText', label: 'Billede og tekst' },
    { type: 'text', label: 'Tekst' }
]
</script>

<template>
    <div class="section-selector">
        <h3>Tilføj indholdsmodul</h3>
        <div class="section-options">
            <AtomsBaseButton
                v-for="section in sectionTypes"
                :key="section.type"
                variant="secondary"
                @click="emit('select', section.type)"
            >
                + {{ section.label }}
            </AtomsBaseButton>
        </div>
    </div>
</template>

<style scoped>
.section-selector { margin: 20px 0; }
.section-selector h3 { margin-bottom: 12px; }
.section-options { display: flex; flex-wrap: wrap; gap: var(--ui-space-sm, 8px); }
</style>
