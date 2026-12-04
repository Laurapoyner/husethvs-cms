
<script setup>
    // Fælles ikonknap til hele CMS'et
    const props = defineProps({
        icon: {
            type: String,
            required: true,
            validator: value => [
                'up',
                'down',
                'trash',
                'chevron-right',
                'chevron-down'
            ].includes(value)
        },

        // Beskrivende tekst til tilgængelighed og tooltip
        label: {
            type: String,
            required: true
        },

        variant: {
            type: String,
            default: 'default',
            validator: value => [
                'default',
                'danger'
            ].includes(value)
        },

        disabled: {
            type: Boolean,
            default: false
        }
    })
</script>

<template>
    <button type="button"
            class="base-icon-button"
            :class="`base-icon-button--${props.variant}`"
            :disabled="props.disabled"
            :aria-label="props.label"
            :title="props.label">
        <svg viewBox="0 0 24 24"
             aria-hidden="true"
             fill="none"
             stroke="currentColor"
             stroke-width="1.8"
             stroke-linecap="round"
             stroke-linejoin="round">
            <!-- Flyt op -->
            <path v-if="icon === 'up'"
                  d="M12 19V5M5 12l7-7 7 7" />

            <!-- Flyt ned -->
            <path v-else-if="icon === 'down'"
                  d="M12 5v14m-7-7 7 7 7-7" />

            <!-- Slet -->
            <path v-else-if="icon === 'trash'"
                  d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m5 4v7m4-7v7" />

            <!-- Åbn -->
            <path v-else-if="icon === 'chevron-right'"
                  d="m9 18 6-6-6-6" />

            <!-- Luk -->
            <path v-else-if="icon === 'chevron-down'"
                  d="m6 9 6 6 6-6" />
        </svg>
    </button>
</template>

<style scoped>
    .base-icon-button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        width: 32px;
        height: 32px;
        padding: 7px;
        background: var(--ui-action-bg, #f0f2f5);
        color: var(--ui-text, #303030);
        border: 1px solid var(--ui-border, #dedee3);
        border-radius: var(--ui-radius-sm, 6px);
        cursor: pointer;
        transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
    }

        .base-icon-button svg {
            width: 17px;
            height: 17px;
        }

    /* Almindelige knapper */
    .base-icon-button--default:hover:not(:disabled) {
        background: #e2e7ee;
        border-color: #c6ced8;
    }

    /* Sletteknapper */
    .base-icon-button--danger {
        background: #fff0ef;
        color: var(--ui-danger, #b42318);
        border-color: #f2d3d0;
    }

        .base-icon-button--danger:hover:not(:disabled) {
            background: #ffe0dd;
            border-color: #e8aaa4;
        }

    /* Tastaturnavigation */
    .base-icon-button:focus-visible {
        outline: 2px solid var(--ui-focus, #2563eb);
        outline-offset: 2px;
    }

    /* Deaktiverede knapper */
    .base-icon-button:disabled {
        opacity: 0.4;
        cursor: not-allowed;
    }
</style>
