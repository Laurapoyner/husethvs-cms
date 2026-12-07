<script setup>
    import { computed } from 'vue'

    const props = defineProps({
        modelValue: {
            type: Object,
            default: () => ({})
        }
    })

    const emit = defineEmits(['update:modelValue'])

    // Henter hjemmesidens globale designindstillinger.
    const { data: siteSettings } = useFetch(
        '/api/site-settings',
        {
            key: '/api/site-settings'
        }
    )

    const colors = computed(() =>
        siteSettings.value?.colors ?? {}
    )

    // Genbruger hjemmesidens standardfarver.
    const colorPresets = computed(() => [
        {
            label: 'Primærfarve',
            value: colors.value.primary
        },
        {
            label: 'Baggrundsfarve',
            value: colors.value.background
        },
        {
            label: 'Tekstfarve',
            value: colors.value.text
        },
        {
            label: 'Sekundær baggrund',
            value: colors.value.surface
        }
    ].filter(color =>
        /^#[0-9a-fA-F]{6}$/.test(color.value)
    ))

    const backgroundColor = computed(() =>
        props.modelValue?.backgroundColor ?? null
    )

    const textColor = computed(() =>
        props.modelValue?.textColor ?? null
    )

    // Konfiguration af farvevælgerne.
    const colorFields = computed(() => [
        {
            key: 'backgroundColor',
            label: 'Baggrundsfarve',
            value: backgroundColor.value,
            fallback: colors.value.background
        },
        {
            key: 'textColor',
            label: 'Tekstfarve',
            value: textColor.value,
            fallback: colors.value.text
        }
    ])

    // Kontrollerer den valgte farve.
    function isSelected(value, color) {
        return typeof value === 'string' &&
            value.toLowerCase() === color.toLowerCase()
    }

    // Opdaterer modulets farver.
    function update(field, value) {
        emit('update:modelValue', {
            backgroundColor: backgroundColor.value,
            textColor: textColor.value,
            [field]: value
        })
    }

    // Tillader kun gyldige HEX-farver.
    function chooseColor(field, value) {
        if (
            value === null ||
            /^#[0-9a-fA-F]{6}$/.test(value)
        ) {
            update(field, value)
        }
    }

    // Nulstiller modulets individuelle farver.
    function reset() {
        emit('update:modelValue', {
            backgroundColor: null,
            textColor: null
        })
    }
</script>

<template>
    <details class="section-design-editor">

        <summary>
            Design og farver
        </summary>

        <div class="design-fields">

            <!-- FARVEVÆLGERE -->
            <div v-for="field in colorFields"
                 :key="field.key"
                 class="design-field">

                <span class="design-label">

                    {{ field.label }}

                </span>

                <div class="swatches"
                     role="group"
                     :aria-label="field.label">

                    <!-- STANDARDFARVE -->
                    <AtomsBaseButton variant="secondary"
                                     class="auto-swatch"
                                     :class="{
                            selected: field.value === null
                        }"
                                     :aria-pressed="field.value === null"
                                     :aria-label="`${field.label}: Standard`"
                                     @click="chooseColor(field.key, null)">

                        Standard

                    </AtomsBaseButton>

                    <!-- HJEMMESIDENS FARVEPALET -->
                    <button v-for="color in colorPresets"
                            :key="color.label"
                            type="button"
                            class="swatch"
                            :style="{
                            backgroundColor: color.value
                        }"
                            :class="{
                            selected: isSelected(
                                field.value,
                                color.value
                            )
                        }"
                            :title="`${color.label}: ${color.value}`"
                            :aria-label="
                            `${field.label}: ${color.label},
                            ${color.value}`
                        "
                            :aria-pressed="
                            isSelected(field.value, color.value)
                        "
                            @click="
                            chooseColor(
                                field.key,
                                color.value
                            )
                        " />

                    <!-- INDIVIDUEL FARVE -->
                    <label class="custom-color">

                        <span>Egen farve</span>

                        <input type="color"
                               :aria-label="
                                `Vælg ${field.label.toLowerCase()}`
                            "
                               :value="
                                field.value ??
                                field.fallback ??
                                '#000000'
                            "
                               @input="
                                chooseColor(
                                    field.key,
                                    $event.target.value
                                )
                            " />

                    </label>

                </div>

            </div>

            <p class="color-hint">

                Farvepaletten hentes fra
                Hjemmesideindstillinger.

            </p>

            <!-- NULSTIL -->
            <AtomsBaseButton variant="secondary"
                             class="reset-button"
                             @click="reset">

                Nulstil farver

            </AtomsBaseButton>

        </div>

    </details>
</template>

<style scoped>
    .section-design-editor {
        border: 1px solid var(--huset-border, #dedbd3);
        border-radius: 14px;
        background: var(--huset-surface, #fff);
        overflow: hidden;
    }

        .section-design-editor summary {
            cursor: pointer;
            padding: 13px 14px;
            font-weight: 750;
            font-size: 13px;
            background: var(--huset-surface-soft, #eeece6);
        }

    /* Farveindstillinger */

    .design-fields {
        display: grid;
        gap: 17px;
        padding: 16px;
    }

    .design-field {
        display: grid;
        gap: 9px;
        min-width: 0;
    }

    .design-label {
        font-size: 12px;
        font-weight: 750;
        color: var(--huset-text, #191919);
    }

    /* Farvepalet */

    .swatches {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px;
    }

    .swatch {
        width: 31px;
        height: 31px;
        padding: 0;
        border: 1px solid #c9c5bd;
        border-radius: 10px;
        cursor: pointer;
    }

        .swatch.selected,
        .auto-swatch.selected {
            outline: 2px solid var(--huset-dark, #242321);
            outline-offset: 2px;
        }

    /* Individuel farve */

    .custom-color {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        font-size: 11px;
    }

        .custom-color input {
            width: 32px;
            height: 32px;
            padding: 1px;
            border: none;
            background: transparent;
            cursor: pointer;
        }

    /* Hjælpetekst */

    .color-hint {
        margin: 0;
        font-size: 11px;
        color: var(--huset-muted, #72706a);
        line-height: 1.5;
    }

    /* Handlinger */

    .auto-swatch,
    .reset-button {
        padding: 8px 10px;
        font-size: 12px;
    }

    .reset-button {
        justify-self: start;
    }

    /* Tilgængelighed */

    .swatch:focus-visible,
    .custom-color input:focus-visible,
    summary:focus-visible {
        outline: 2px solid var(--ui-focus, #242321);
        outline-offset: 3px;
    }
</style>