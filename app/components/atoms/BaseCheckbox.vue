<script setup>
// Checkbox med boolean v-model
const props = defineProps({
    modelValue: {
        type: Boolean,
        default: false
    },
    disabled: {
        type: Boolean,
        default: false
    }
})

const emit = defineEmits(['update:modelValue'])

function handleChange(event) {
    emit('update:modelValue', event.target.checked)
}
</script>

<template>
    <input
        type="checkbox"
        :checked="props.modelValue"
        :disabled="props.disabled"
        class="base-checkbox"
        @change="handleChange"
    />
</template>

<style scoped>
.base-checkbox {
    width: 18px;
    height: 18px;
    margin: 0;
    accent-color: var(--color-primary, var(--ui-text, #222));
    cursor: pointer;
}

.base-checkbox:focus-visible {
    outline: 3px solid var(--ui-focus, #2563eb);
    outline-offset: 2px;
}

.base-checkbox:disabled {
    opacity: 0.5;
    cursor: not-allowed;
}
</style>
