
<script setup>
    import { ref } from 'vue'

    const emit = defineEmits(['select'])
    const isOpen = ref(false)

    const sectionTypes = [
        {
            type: 'hero',
            label: 'Hero',
            description: 'Stort billede og introduktion'
        },
        {
            type: 'imageText',
            label: 'Billede og tekst',
            description: 'Indhold side om side'
        },
        {
            type: 'text',
            label: 'Tekst',
            description: 'Overskrift og brødtekst'
        },
        {
            type: 'openingHours',
            label: 'Åbningstider',
            description: 'Åbne og lukkede dage'
        },
        {
            type: 'contact',
            label: 'Kontaktoplysninger',
            description: 'Adresse, telefon og e-mail'
        },
        {
            type: 'gallery',
            label: 'Billedgalleri',
            description: 'Flere billeder og forskellige layouts'
        }
    ]

    function selectType(type) {
        emit('select', type)
        isOpen.value = false
    }
</script>

<template>
    <div class="section-selector">
        <AtomsBaseButton variant="secondary"
                         class="add-trigger"
                         :aria-expanded="isOpen"
                         aria-controls="section-type-options"
                         @click="isOpen = !isOpen">
            {{ isOpen ? 'Luk modulvalg' : '+ Tilføj modul' }}
        </AtomsBaseButton>

        <div v-if="isOpen"
             id="section-type-options"
             class="section-options">
            <p class="options-title">Vælg modultype</p>

            <button v-for="section in sectionTypes"
                    :key="section.type"
                    type="button"
                    class="type-option"
                    @click="selectType(section.type)">
                <span class="option-text">
                    <strong>{{ section.label }}</strong>
                    <small>{{ section.description }}</small>
                </span>

                <svg viewBox="0 0 24 24"
                     aria-hidden="true"
                     fill="none"
                     stroke="currentColor"
                     stroke-width="1.8"
                     stroke-linecap="round"
                     stroke-linejoin="round">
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
    }

    .add-trigger {
        width: 100%;
    }

    .section-options {
        margin-top: 9px;
        padding: 7px;
        background: var(--ui-surface, #fff);
        border: 1px solid var(--ui-border, #dedee3);
        border-radius: var(--ui-radius-md, 8px);
        box-shadow: 0 3px 14px rgba(0, 0, 0, .05);
    }

    .options-title {
        margin: 6px 8px 7px;
        color: var(--ui-muted, #666);
        font-size: 12px;
    }

    .type-option {
        display: flex;
        width: 100%;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 10px;
        border: 0;
        border-radius: 6px;
        background: transparent;
        color: var(--ui-text, #303030);
        text-align: left;
        font: inherit;
        cursor: pointer;
    }

        .type-option + .type-option {
            border-top: 1px solid #f1f1f1;
        }

        .type-option:hover {
            background: #f2f4f6;
        }

        .type-option:focus-visible {
            outline: 2px solid var(--ui-focus, #2563eb);
            outline-offset: -2px;
        }

    .option-text {
        display: flex;
        flex-direction: column;
        gap: 3px;
    }

        .option-text strong {
            font-size: 13px;
        }

        .option-text small {
            font-size: 11px;
            color: var(--ui-muted, #666);
        }

    .type-option svg {
        flex: none;
        width: 15px;
        height: 15px;
    }
</style>
