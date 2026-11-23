<script setup>
// Genanvendelig knap med tre udseender
const props = defineProps({
    variant: {
        type: String,
        default: 'primary',
        validator: value => ['primary', 'secondary', 'danger'].includes(value)
    },
    type: {
        type: String,
        default: 'button',
        validator: value => ['button', 'submit', 'reset'].includes(value)
    },
    disabled: {
        type: Boolean,
        default: false
    }
})
</script>

<template>
    <button
        :type="props.type"
        :disabled="props.disabled"
        class="base-button"
        :class="`base-button--${props.variant}`"
    >
        <slot />
    </button>
</template>

<style scoped>
.base-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--ui-space-sm, 8px);
    padding: 12px 18px;
    border: 1px solid transparent;
    border-radius: var(--ui-radius-sm, 6px);
    font: inherit;
    font-weight: 500;
    line-height: 1.3;
    cursor: pointer;
    transition: opacity 0.2s, background-color 0.2s;
}

.base-button:disabled {
    opacity: 0.4;
    cursor: not-allowed;
}

.base-button:focus-visible {
    outline: 3px solid var(--ui-focus, #2563eb);
    outline-offset: 2px;
}

.base-button--primary {
    background: var(--color-primary, var(--ui-text, #222));
    color: var(--ui-surface, #fff);
}

.base-button--secondary {
    background: var(--ui-surface, #fff);
    color: var(--ui-text, #222);
    border-color: var(--ui-border, #ccc);
}

.base-button--danger {
    background: var(--ui-danger, #b42318);
    color: var(--ui-surface, #fff);
}

.base-button:not(:disabled):hover {
    opacity: 0.85;
}
</style>
