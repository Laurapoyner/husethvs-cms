<script setup>
// Almindeligt tekstfelt med v-model
const props = defineProps({
    modelValue: {
        type: [String, Number],
        default: ''
    },
    type: {
        type: String,
        default: 'text'
    },
    invalid: {
        type: Boolean,
        default: false
    }
})

const emit = defineEmits(['update:modelValue'])

function handleInput(event) {
    emit('update:modelValue', event.target.value)
}
</script>

<template>
    <input
        :type="props.type"
        :value="props.modelValue"
        :aria-invalid="props.invalid || undefined"
        class="base-input"
        :class="{ 'base-input--invalid': props.invalid }"
        @input="handleInput"
    />
</template>

<style scoped>
.base-input {
    display: block;
    width: 100%;
    min-width: 0;
    box-sizing: border-box;
    padding: 12px;
    border: 1px solid var(--ui-border, #bdbdbd);
    border-radius: var(--ui-radius-sm, 6px);
    background: var(--ui-surface, #fff);
    color: var(--ui-text, #222);
    font: inherit;
}

.base-input:focus-visible {
    outline: 3px solid var(--ui-focus, #2563eb);
    outline-offset: 1px;
}

.base-input--invalid {
    border-color: var(--ui-danger, #b42318);
}

.base-input:disabled {
    background: #f2f2f2;
    cursor: not-allowed;
}
</style>
