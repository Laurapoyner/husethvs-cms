
<script setup>
    import BaseButton from '~/components/atoms/BaseButton.vue'

    const props = defineProps({
        saving: {
            type: Boolean,
            default: false
        },
        disabled: {
            type: Boolean,
            default: false
        },
        dirty: {
            type: Boolean,
            default: false
        },
        saved: {
            type: Boolean,
            default: false
        },
        saveLabel: {
            type: String,
            default: 'Gem ændringer'
        },
        cancelLabel: {
            type: String,
            default: 'Annuller'
        },
        showCancel: {
            type: Boolean,
            default: false
        },
        submit: {
            type: Boolean,
            default: true
        },
        sticky: {
            type: Boolean,
            default: false
        }
    })

    const emit = defineEmits(['save', 'cancel'])
</script>

<template>
    <div class="form-actions"
         :class="{ 'form-actions--sticky': sticky }">

        <!-- Feedback fra formularen -->
        <div v-if="$slots.feedback"
             class="form-actions__feedback">

            <slot name="feedback" />

        </div>

        <div class="form-actions__row">

            <!-- Status for ændringer -->
            <div v-if="sticky || dirty"
                 class="form-actions__status"
                 role="status">

                <!-- Gemmer -->
                <span v-if="saving"
                      class="form-actions__state form-actions__saving">

                    <span class="status-spinner"
                          aria-hidden="true" />

                    Gemmer dine ændringer...

                </span>

                <!-- Ugemte ændringer -->
                <span v-else-if="dirty"
                      class="form-actions__state form-actions__dirty">

                    <span class="status-dot"
                          aria-hidden="true" />

                    Ugemte ændringer

                </span>

                <!-- Gemt -->
                <span v-else-if="saved"
                      class="form-actions__state form-actions__saved">

                    <svg class="status-icon"
                         viewBox="0 0 24 24"
                         fill="none"
                         stroke="currentColor"
                         stroke-width="2"
                         stroke-linecap="round"
                         stroke-linejoin="round"
                         aria-hidden="true">

                        <circle cx="12" cy="12" r="9" />
                        <path d="m8 12 3 3 5-6" />

                    </svg>

                    Ændringerne er gemt

                </span>

                <!-- Ingen ændringer -->
                <span v-else-if="sticky"
                      class="form-actions__state form-actions__clean">

                    <svg class="status-icon"
                         viewBox="0 0 24 24"
                         fill="none"
                         stroke="currentColor"
                         stroke-width="2"
                         stroke-linecap="round"
                         stroke-linejoin="round"
                         aria-hidden="true">

                        <path d="m5 12 4 4L19 6" />

                    </svg>

                    Alle ændringer er gemt

                </span>

            </div>

            <!-- Formularhandlinger -->
            <div class="form-actions__buttons">

                <BaseButton class="form-actions__save"
                            variant="primary"
                            :type="submit ? 'submit' : 'button'"
                            :disabled="saving || disabled"
                            @click="!submit && emit('save')">

                    {{ saving ? 'Gemmer...' : saveLabel }}

                </BaseButton>

                <BaseButton v-if="showCancel"
                            type="button"
                            variant="secondary"
                            :disabled="saving"
                            @click="emit('cancel')">

                    {{ cancelLabel }}

                </BaseButton>

                <slot />

            </div>

        </div>
    </div>
</template>

<style scoped>
    .form-actions {
        display: flex;
        flex-direction: column;
        gap: 12px;
    }

    .form-actions__row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 12px;
    }

    .form-actions__status:empty,
    .form-actions__feedback:empty {
        display: none;
    }

    .form-actions__buttons {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 9px;
    }

    /* Statustekst */

    .form-actions__state {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        font-size: 13px;
        font-weight: 600;
        line-height: 1.5;
    }

    .form-actions__clean,
    .form-actions__saving {
        color: var(--huset-muted, #72706a);
    }

    .form-actions__dirty {
        color: var(--huset-text, #191919);
    }

    .form-actions__saved {
        color: var(--huset-success, #1d6b45);
    }

    /* Statusikoner */

    .status-icon {
        width: 16px;
        height: 16px;
        flex-shrink: 0;
    }

    .status-dot {
        width: 9px;
        height: 9px;
        border-radius: 50%;
        background: #d52625;
        flex-shrink: 0;
    }

    .status-spinner {
        width: 15px;
        height: 15px;
        border: 2px solid #dedbd3;
        border-top-color: var(--huset-muted, #72706a);
        border-radius: 50%;
        flex-shrink: 0;
        animation: spin .8s linear infinite;
    }

    @keyframes spin {
        to {
            transform: rotate(360deg);
        }
    }

    /* Flydende gemmebjælke */

    .form-actions--sticky {
        position: sticky;
        bottom: max(12px, env(safe-area-inset-bottom));
        z-index: 30;
        padding: 16px 20px;
        background: rgba(255, 255, 255, .82);
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        border: 1px solid var(--huset-border, #dedbd3);
        border-radius: var(--huset-radius-card, 20px);
        box-shadow: 0 6px 24px rgba(25, 25, 25, .08);
    }

        .form-actions--sticky .form-actions__buttons {
            margin-left: auto;
        }

        /* Deaktiveret gemmeknap */

        .form-actions--sticky .form-actions__save:disabled {
            background: #dedbd5;
            border-color: #dedbd5;
            color: #918e88;
            opacity: 1;
            cursor: not-allowed;
        }

    /* Responsivt layout */

    @media (max-width: 600px) {
        .form-actions__buttons {
            width: 100%;
        }

        .form-actions--sticky {
            padding: 12px;
            bottom: max(8px, env(safe-area-inset-bottom));
        }

            .form-actions--sticky .form-actions__row {
                gap: 10px;
            }

            .form-actions--sticky .form-actions__buttons {
                justify-content: flex-end;
            }

        .form-actions__state {
            font-size: 12px;
        }
    }

    @media (prefers-reduced-motion: reduce) {
        .status-spinner {
            animation: none;
        }
    }
</style>
