<script setup>
// Dropdown med v-model og valgmuligheder
const props = defineProps({
    modelValue: {
        type: [String, Number],
        default: ''
    },
    options: {
        type: Array,
        default: () => []
    },
    placeholder: {
        type: String,
        default: ''
    },
    invalid: {
        type: Boolean,
        default: false
    }
})

const emit = defineEmits(['update:modelValue'])

function handleChange(event) {
    emit('update:modelValue', event.target.value)
}
</script>

<template>
    <select
        :value="props.modelValue"
        :aria-invalid="props.invalid || undefined"
        class="base-select"
        :class="{ 'base-select--invalid': props.invalid }"
        @change="handleChange"
    >
        <option v-if="props.placeholder" value="" disabled>
            {{ props.placeholder }}
        </option>
        <option
            v-for="option in props.options"
            :key="option.value"
            :value="option.value"
        >
            {{ option.label }}
        </option>
    </select>
</template>

<style scoped>
.base-select {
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

.base-select:focus-visible {
    outline: 3px solid var(--ui-focus, #2563eb);
    outline-offset: 1px;
}

.base-select--invalid {
    border-color: var(--ui-danger, #b42318);
}

.base-select:disabled {
    background: #f2f2f2;
    cursor: not-allowed;
}
</style>
