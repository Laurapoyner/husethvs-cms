<script setup>
import { computed, useId } from 'vue'

const props = defineProps({
    modelValue: { type: String, default: '#FFFFFF' },
    label: { type: String, required: true },
    id: { type: String, default: '' },
    disabled: { type: Boolean, default: false }
})
const emit = defineEmits(['update:modelValue'])
const generatedId = useId()
const fieldId = props.id || generatedId
const validColor = computed(() => /^#[0-9a-f]{6}$/i.test(props.modelValue))
const colorPickerValue = computed(() => validColor.value ? props.modelValue : '#FFFFFF')
</script>

<template>
    <div class="color-field">
        <label :for="`${fieldId}-hex`">{{ label }}</label>
        <div class="color-field__controls">
            <input
                :id="`${fieldId}-picker`"
                type="color"
                class="color-field__picker"
                :value="colorPickerValue"
                :disabled="disabled"
                :aria-label="`${label} – farvevælger`"
                @input="emit('update:modelValue', $event.target.value)"
            />
            <input
                :id="`${fieldId}-hex`"
                class="color-field__hex"
                type="text"
                :value="modelValue"
                maxlength="7"
                spellcheck="false"
                :disabled="disabled"
                :aria-invalid="!validColor"
                :aria-describedby="!validColor ? `${fieldId}-error` : undefined"
                @input="emit('update:modelValue', $event.target.value)"
            />
        </div>
        <small v-if="!validColor" :id="`${fieldId}-error`" class="color-field__error">Brug en HEX-farve, fx #242321.</small>
    </div>
</template>

<style scoped>
.color-field { display: grid; min-width: 0; gap: 7px; }
.color-field > label { font-size: 12px; font-weight: 750; color: var(--huset-text, #191919); }
.color-field__controls { display: flex; align-items: center; gap: 9px; min-width: 0; }
.color-field__picker {
    flex: 0 0 46px;
    width: 46px;
    height: 44px;
    padding: 4px;
    background: white;
    border: 1px solid var(--huset-border, #dedbd3);
    border-radius: 11px;
    cursor: pointer;
}
.color-field__hex {
    width: 100%;
    min-width: 0;
    min-height: 44px;
    padding: 9px 12px;
    border: 1px solid var(--huset-border, #dedbd3);
    border-radius: 11px;
    background: white;
    color: var(--huset-text, #191919);
    font: inherit;
    font-size: 14px;
}
.color-field__hex[aria-invalid='true'] { border-color: var(--huset-danger, #9b3d35); }
.color-field__error { color: var(--huset-danger, #9b3d35); font-size: 12px; }
.color-field__controls :is(input):focus-visible { outline: 2px solid var(--ui-focus, #242321); outline-offset: 2px; }
</style>
