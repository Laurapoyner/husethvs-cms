<script setup>
// Kombinerer label, input-slot, hjælpetekst og fejlbesked
const props = defineProps({
    id: {
        type: String,
        required: true
    },
    label: {
        type: String,
        required: true
    },
    hint: {
        type: String,
        default: ''
    },
    error: {
        type: String,
        default: ''
    },
    required: {
        type: Boolean,
        default: false
    }
})
</script>

<template>
    <div class="form-field">
        <AtomsBaseLabel :for="props.id" :required="props.required">
            {{ props.label }}
        </AtomsBaseLabel>

        <!-- Feltet indsættes af komponenten, der bruger FormField -->
        <slot
            :id="props.id"
            :invalid="Boolean(props.error)"
            :described-by="props.error ? `${props.id}-error` : (props.hint ? `${props.id}-hint` : undefined)"
        />

        <p v-if="props.error" :id="`${props.id}-error`" class="field-error">
            {{ props.error }}
        </p>
        <p v-else-if="props.hint" :id="`${props.id}-hint`" class="field-hint">
            {{ props.hint }}
        </p>
    </div>
</template>

<style scoped>
.form-field {
    display: flex;
    flex-direction: column;
    gap: var(--ui-space-sm, 8px);
    min-width: 0;
}

.field-hint,
.field-error {
    margin: 0;
    font-size: 0.875rem;
}

.field-hint {
    color: var(--ui-muted, #666);
}

.field-error {
    color: var(--ui-danger, #b42318);
}
</style>
