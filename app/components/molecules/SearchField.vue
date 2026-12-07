<script setup>
import { useId } from 'vue'

const props = defineProps({
    modelValue: { type: String, default: '' },
    label: { type: String, default: 'Søg' },
    placeholder: { type: String, default: 'Søg…' },
    disabled: { type: Boolean, default: false },
    id: { type: String, default: '' }
})
const emit = defineEmits(['update:modelValue'])
const generatedId = useId()
const inputId = props.id || generatedId

function update(event) {
    emit('update:modelValue', event.target.value)
}
</script>

<template>
    <label class="search-field" :for="inputId">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <circle cx="10.8" cy="10.8" r="6.8" />
            <path d="m16 16 5 5" />
        </svg>
        <span class="sr-only">{{ label }}</span>
        <input
            :id="inputId"
            type="search"
            :value="modelValue"
            :placeholder="placeholder"
            :disabled="disabled"
            autocomplete="off"
            @input="update"
        />
    </label>
</template>

<style scoped>
.search-field {
    display: flex;
    align-items: center;
    gap: 8px;
    box-sizing: border-box;
    min-width: 0;
    min-height: 44px;
    padding: 0 12px;
    border: 1px solid var(--huset-border, #dedbd3);
    border-radius: var(--huset-radius-control, 14px);
    background: #fff;
    color: var(--huset-muted, #72706a);
}
.search-field svg { width: 18px; height: 18px; flex: none; }
.search-field input {
    flex: 1;
    width: 100%;
    min-width: 0;
    padding: 10px 0;
    border: 0;
    outline: none;
    background: transparent;
    color: var(--huset-text, #191919);
    font: inherit;
    font-size: 13px;
}
.search-field:focus-within { outline: 2px solid var(--ui-focus, #242321); outline-offset: 2px; }
.search-field:has(input:disabled) { opacity: .6; }
.sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
}
</style>
