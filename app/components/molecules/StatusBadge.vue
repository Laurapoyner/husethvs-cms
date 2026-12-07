<script setup>
const props = defineProps({
    variant: {
        type: String,
        default: 'neutral',
        validator: value => [
            'neutral', 'success', 'warning', 'danger', 'info'
        ].includes(value)
    },
    label: { type: String, default: '' },
    dot: { type: Boolean, default: true }
})
</script>

<template>
    <span class="status-badge" :class="`status-badge--${props.variant}`">
        <span v-if="dot" class="status-dot" aria-hidden="true"></span>
        <slot>{{ label }}</slot>
    </span>
</template>

<style scoped>
.status-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    max-width: 100%;
    padding: 6px 10px;
    border-radius: 999px;
    background: var(--huset-soft, #eeece6);
    color: var(--huset-muted, #72706a);
    font-size: 12px;
    font-weight: 750;
    line-height: 1.25;
    white-space: nowrap;
}
.status-dot {
    flex: none;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: currentColor;
}
.status-badge--success {
    background: var(--huset-success-bg, #e5f2eb);
    color: var(--huset-success, #1d6b45);
}
.status-badge--warning {
    background: var(--huset-warning-bg, #f4ecd8);
    color: var(--huset-warning, #8a6418);
}
.status-badge--danger {
    background: var(--huset-danger-bg, #f6e7e4);
    color: var(--huset-danger, #9b3d35);
}
.status-badge--info { background: #eaf3fb; color: #3174a4; }
</style>
