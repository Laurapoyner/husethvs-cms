<script setup>
const props = defineProps({
    variant: {
        type: String,
        default: 'info',
        validator: value => ['info', 'success', 'error'].includes(value)
    }
})
</script>

<template>
    <p
        class="alert-message"
        :class="`alert-message--${props.variant}`"
        :role="props.variant === 'error' ? 'alert' : 'status'"
    >
        <slot />
    </p>
</template>

<style scoped>
.alert-message {
    padding: 12px;
    margin: 0;
    border-radius: var(--ui-radius-sm, 6px);
    font-size: 0.875rem;
}
.alert-message--error {
    background: #fff1f0;
    color: var(--ui-danger, #b42318);
}
.alert-message--success {
    background: #ecfdf3;
    color: var(--ui-success, #16703c);
}
.alert-message--info {
    background: #eff6ff;
    color: #1d4ed8;
}
</style>
