<script setup>
import { computed } from 'vue'

const props = defineProps({
    value: { type: Number, default: 0 },
    max: { type: Number, default: 100 },
    label: { type: String, default: 'Fremdrift' },
    variant: {
        type: String,
        default: 'default',
        validator: value => ['default', 'success', 'warning'].includes(value)
    },
    height: { type: String, default: '8px' }
})

const safeMax = computed(() => Math.max(1, Number(props.max) || 100))
const safeValue = computed(() => Math.max(0, Math.min(Number(props.value) || 0, safeMax.value)))
const percent = computed(() => (safeValue.value / safeMax.value) * 100)
</script>

<template>
    <div
        class="progress-bar"
        :class="`progress-bar--${variant}`"
        :style="{ '--progress-height': height }"
        role="progressbar"
        :aria-label="label"
        :aria-valuemin="0"
        :aria-valuemax="safeMax"
        :aria-valuenow="safeValue"
    >
        <span class="progress-fill" :style="{ width: `${percent}%` }"></span>
    </div>
</template>

<style scoped>
.progress-bar {
    width: 100%;
    height: var(--progress-height);
    overflow: hidden;
    border-radius: 999px;
    background: var(--huset-soft, #eeece6);
}
.progress-fill {
    display: block;
    height: 100%;
    background: var(--progress-color, #357dad);
    border-radius: inherit;
    transition: width 180ms ease;
}
.progress-bar--success { --progress-color: var(--huset-success, #1d6b45); }
.progress-bar--warning { --progress-color: var(--huset-warning, #8a6418); }
@media (prefers-reduced-motion: reduce) {
    .progress-fill { transition: none; }
}
</style>
