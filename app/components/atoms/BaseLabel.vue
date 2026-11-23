<script setup>
// Label forbindes til et felt med for/id
const props = defineProps({
    for: {
        type: String,
        required: true
    },
    required: {
        type: Boolean,
        default: false
    }
})
</script>

<template>
    <label :for="props.for" class="base-label">
        <slot />
        <span v-if="props.required" aria-hidden="true" class="required-mark">*</span>
    </label>
</template>

<style scoped>
.base-label {
    display: inline-block;
    color: var(--ui-text, #222);
    font: inherit;
    font-weight: 500;
}

.required-mark {
    color: var(--ui-danger, #b42318);
    margin-left: 4px;
}
</style>
