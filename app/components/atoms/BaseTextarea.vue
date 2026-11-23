<script setup>
// Tekstområde med v-model
const props = defineProps({
    modelValue: {
        type: String,
        default: ''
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
    <textarea
        :value="props.modelValue"
        :aria-invalid="props.invalid || undefined"
        class="base-textarea"
        :class="{ 'base-textarea--invalid': props.invalid }"
        @input="handleInput"
    ></textarea>
</template>

<style scoped>
.base-textarea {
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
    resize: vertical;
}

.base-textarea:focus-visible {
    outline: 3px solid var(--ui-focus, #2563eb);
    outline-offset: 1px;
}

.base-textarea--invalid {
    border-color: var(--ui-danger, #b42318);
}

.base-textarea:disabled {
    background: #f2f2f2;
    cursor: not-allowed;
}
</style>
