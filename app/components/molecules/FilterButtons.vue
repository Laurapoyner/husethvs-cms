<script setup>
const props = defineProps({
    modelValue: { type: [String, Number], default: 'all' },
    options: { type: Array, default: () => [] },
    label: { type: String, default: 'Filtre' },
    disabled: { type: Boolean, default: false }
})
const emit = defineEmits(['update:modelValue'])

function optionValue(option) {
    return option.value ?? option.id
}
</script>

<template>
    <div class="filter-buttons" role="group" :aria-label="label">
        <button
            v-for="option in options"
            :key="optionValue(option)"
            type="button"
            class="filter-button"
            :class="{ 'filter-button--active': modelValue === optionValue(option) }"
            :aria-pressed="modelValue === optionValue(option)"
            :disabled="disabled || Boolean(option.disabled)"
            @click="emit('update:modelValue', optionValue(option))"
        >
            {{ option.label }}
            <span v-if="typeof option.count === 'number'" class="filter-count">{{ option.count }}</span>
        </button>
    </div>
</template>

<style scoped>
.filter-buttons { display: flex; flex-wrap: wrap; gap: 7px; }
.filter-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    min-height: 39px;
    padding: 8px 12px;
    border: 1px solid var(--huset-border, #dedbd3);
    border-radius: 10px;
    background: var(--huset-bg, #f6f4ef);
    color: var(--huset-text, #191919);
    font: inherit;
    font-size: 12px;
    font-weight: 750;
    cursor: pointer;
}
.filter-button:hover:not(:disabled) { filter: brightness(.97); }
.filter-button--active { color: #fff; background: var(--huset-dark, #242321); border-color: var(--huset-dark, #242321); }
.filter-count {
    display: inline-grid;
    min-width: 21px;
    padding: 3px 5px;
    place-items: center;
    border-radius: 7px;
    background: #0000000c;
    font-size: 11px;
    font-variant-numeric: tabular-nums;
}
.filter-button--active .filter-count { background: #ffffff2a; }
.filter-button:disabled { opacity: .5; cursor: not-allowed; }
.filter-button:focus-visible { outline: 2px solid var(--ui-focus, #242321); outline-offset: 2px; }
</style>
