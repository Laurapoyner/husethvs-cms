<script setup>
    import { ref } from 'vue'
    import { sectionLabels } from '~/utils/sectionHelpers'

    const emit = defineEmits(['select'])
    const isOpen = ref(false)

    const sectionTypes = [
        {
            type: 'hero',
            description: 'Stort banner med billede og introduktion'
        },
        {
            type: 'imageText',
            description: 'Billede og tekst ved siden af hinanden'
        },
        {
            type: 'text',
            description: 'Overskrift og brødtekst'
        },
        {
            type: 'openingHours',
            description: 'Vis virksomhedens åbningstider'
        },
        {
            type: 'contact',
            description: 'Adresse, telefon og e-mail'
        },
        {
            type: 'gallery',
            description: 'Vis flere billeder samlet'
        }
    ]

    // Tilføjer det valgte modul og lukker modulvælgeren.
    function selectType(type) {
        emit('select', type)
        isOpen.value = false
    }
</script>

<template>
    <div class="section-selector">

        <!-- ÅBN OG LUK MODULVÆLGER -->
        <AtomsBaseButton variant="secondary"
                         class="add-trigger"
                         :aria-expanded="isOpen"
                         aria-controls="section-type-options"
                         @click="isOpen = !isOpen">

            <svg viewBox="0 0 24 24"
                 fill="none"
                 stroke="currentColor"
                 stroke-width="1.8"
                 stroke-linecap="round"
                 aria-hidden="true">

                <path v-if="isOpen"
                      d="m6 6 12 12M18 6 6 18" />

                <path v-else
                      d="M12 5v14M5 12h14" />

            </svg>

            {{ isOpen ? 'Luk modulvalg' : 'Tilføj modul' }}

        </AtomsBaseButton>

        <!-- MODULTYPER -->
        <div v-show="isOpen"
             id="section-type-options"
             class="section-options">

            <p class="options-title">
                Vælg modultype
            </p>

            <button v-for="section in sectionTypes"
                    :key="section.type"
                    type="button"
                    class="type-option"
                    @click="selectType(section.type)">

                <!-- MODULIKON -->
                <span class="option-icon" aria-hidden="true">

                    <svg viewBox="0 0 24 24"
                         fill="none"
                         stroke="currentColor"
                         stroke-width="1.6"
                         stroke-linecap="round"
                         stroke-linejoin="round">

                        <!-- HERO -->
                        <template v-if="section.type === 'hero'">

                            <rect x="3"
                                  y="3"
                                  width="18"
                                  height="18"
                                  rx="2" />

                            <path d="M3 9h18M7 14h10M9 17h6" />

                        </template>

                        <!-- BILLEDE OG TEKST -->
                        <template v-else-if="section.type === 'imageText'">

                            <rect x="3"
                                  y="4"
                                  width="8"
                                  height="16"
                                  rx="1" />

                            <path d="M14 7h7M14 11h7M14 15h5" />

                        </template>

                        <!-- TEKST -->
                        <template v-else-if="section.type === 'text'">

                            <path d="M4 5h16M4 10h12M4 15h16M4 20h9" />

                        </template>

                        <!-- ÅBNINGSTIDER -->
                        <template v-else-if="section.type === 'openingHours'">

                            <circle cx="12" cy="12" r="9" />

                            <path d="M12 7v5l3 2" />

                        </template>

                        <!-- KONTAKTOPLYSNINGER -->
                        <template v-else-if="section.type === 'contact'">

                            <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />

                            <circle cx="12" cy="10" r="2.5" />

                        </template>

                        <!-- BILLEDGALLERI -->
                        <template v-else-if="section.type === 'gallery'">

                            <rect x="3"
                                  y="3"
                                  width="18"
                                  height="18"
                                  rx="2" />

                            <circle cx="8" cy="8" r="1.5" />

                            <path d="m3 17 5-5 4 4 3-3 6 6" />

                        </template>

                    </svg>

                </span>

                <!-- MODULNAVN OG BESKRIVELSE -->
                <span class="option-text">

                    <strong>
                        {{ sectionLabels[section.type] }}
                    </strong>

                    <small>
                        {{ section.description }}
                    </small>

                </span>

                <svg class="option-arrow"
                     viewBox="0 0 24 24"
                     fill="none"
                     stroke="currentColor"
                     stroke-width="1.8"
                     stroke-linecap="round"
                     stroke-linejoin="round"
                     aria-hidden="true">

                    <path d="m9 18 6-6-6-6" />

                </svg>

            </button>

        </div>

    </div>
</template>

<style scoped>
    .section-selector {
        position: relative;
        margin: 12px 0 18px;
        min-width: 0;
    }

    /* Tilføj modul */

    .add-trigger {
        width: 100%;
        min-height: 44px;
    }

        .add-trigger svg {
            width: 17px;
            height: 17px;
            flex-shrink: 0;
        }

    /* Modulvælger */

    .section-options {
        margin-top: 10px;
        padding: 8px;
        background: var(--ui-surface, #fff);
        border: 1px solid var(--ui-border, #dedbd3);
        border-radius: 12px;
        box-shadow: 0 3px 14px rgba(0, 0, 0, .05);
    }

    .options-title {
        margin: 8px 10px 12px;
        color: var(--ui-muted, #666);
        font-size: 13px;
        font-weight: 600;
    }

    /* Modultyper */

    .type-option {
        display: flex;
        align-items: center;
        gap: 12px;
        width: 100%;
        min-width: 0;
        padding: 10px;
        border: 0;
        border-radius: 8px;
        background: transparent;
        color: var(--ui-text, #303030);
        text-align: left;
        font: inherit;
        cursor: pointer;
        transition: background-color .15s ease;
    }

        .type-option + .type-option {
            border-top: 1px solid #f0ede8;
        }

        .type-option:hover {
            background: #f7f5f1;
        }

        .type-option:focus-visible {
            outline: 2px solid var(--ui-focus, #2563eb);
            outline-offset: -2px;
        }

    /* Ikoner */

    .option-icon {
        display: grid;
        place-items: center;
        width: 38px;
        height: 38px;
        flex-shrink: 0;
        border-radius: 10px;
        background: #f3f1ec;
        color: #65594d;
    }

        .option-icon svg {
            width: 22px;
            height: 22px;
        }

    .option-arrow {
        width: 16px;
        height: 16px;
        flex-shrink: 0;
        color: var(--ui-muted, #666);
    }

    /* Modultekst */

    .option-text {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: 4px;
        min-width: 0;
    }

        .option-text strong {
            font-size: 13px;
            font-weight: 700;
        }

        .option-text small {
            color: var(--ui-muted, #666);
            font-size: 11px;
            line-height: 1.5;
        }

    /* Mobil */

    @media (max-width: 600px) {
        .section-options {
            padding: 6px;
        }

        .type-option {
            gap: 10px;
            padding: 10px 8px;
        }

        .option-icon {
            width: 34px;
            height: 34px;
        }

            .option-icon svg {
                width: 19px;
                height: 19px;
            }
    }
</style>