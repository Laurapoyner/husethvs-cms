<script setup>
import { computed } from 'vue'
import BaseButton from '~/components/atoms/BaseButton.vue'

const props = defineProps({
    page: { type: Number, default: 1 },
    totalPages: { type: Number, default: 1 },
    disabled: { type: Boolean, default: false }
})
const emit = defineEmits(['update:page'])

const maxPage = computed(() => Math.max(1, Math.floor(props.totalPages) || 1))
const canPrevious = computed(() => !props.disabled && props.page > 1)
const canNext = computed(() => !props.disabled && props.page < maxPage.value)

function changePage(next) {
    if (props.disabled || next < 1 || next > maxPage.value || next === props.page) return
    emit('update:page', next)
}
</script>

<template>
    <nav v-if="maxPage > 1" class="media-pagination" aria-label="Billedsider">
        <BaseButton variant="secondary" :disabled="!canPrevious" @click="changePage(page - 1)">← Forrige</BaseButton>
        <span aria-live="polite">Side {{ page }} af {{ maxPage }}</span>
        <BaseButton variant="secondary" :disabled="!canNext" @click="changePage(page + 1)">Næste →</BaseButton>
    </nav>
</template>

<style scoped>
.media-pagination { display: flex; justify-content: center; align-items: center; gap: 12px; flex-wrap: wrap; }
.media-pagination > span { color: var(--huset-muted, #72706a); font-size: 13px; font-variant-numeric: tabular-nums; }
@media (max-width: 600px) { .media-pagination { gap: 8px; } }
</style>
