
<script setup>
    import { computed } from 'vue'

    const props = defineProps({
        modelValue: {
            type: Object,
            default: () => ({})
        }
    })

    const emit = defineEmits(['update:modelValue'])

    // HUSETs farvepalette
    const backgroundPresets = [
        '#FFFFFF',
        '#F6F4EF',
        '#EEECE6',
        '#242321'
    ]

    const textPresets = [
        '#191919',
        '#72706A',
        '#FFFFFF'
    ]

    const backgroundColor = computed(
        () => props.modelValue?.backgroundColor ?? null
    )

    const textColor = computed(
        () => props.modelValue?.textColor ?? null
    )

    // Opdaterer farver og fjerner gamle afrundingsvalg
    function update(field, value) {
        emit('update:modelValue', {
            backgroundColor: backgroundColor.value,
            textColor: textColor.value,
            [field]: value
        })
    }

    // Tillader kun gyldige HEX-farver
    function chooseColor(field, value) {
        if (
            value === null ||
            /^#[0-9a-fA-F]{6}$/.test(value)
        ) {
            update(field, value)
        }
    }

    // Nulstiller begge farver
    function reset() {
        emit('update:modelValue', {
            backgroundColor: null,
            textColor: null
        })
    }
</script>

<template>
    <details class="section-design-editor">
        <summary>Design og farver</summary>

        <div class="design-fields">

            <!-- BAGGRUNDSFARVE -->
            <div class="design-field">
                <span class="design-label">
                    Baggrundsfarve
                </span>

                <div class="swatches">
                    <button type="button"
                            class="auto-swatch"
                            :class="{
                            selected: backgroundColor === null
                        }"
                            :aria-pressed="backgroundColor === null"
                            @click="chooseColor('backgroundColor', null)">
                        Standard
                    </button>

                    <button v-for="color in backgroundPresets"
                            :key="color"
                            type="button"
                            class="swatch"
                            :style="{ backgroundColor: color }"
                            :class="{
                            selected: backgroundColor === color
                        }"
                            :aria-label="`Baggrund ${color}`"
                            :aria-pressed="backgroundColor === color"
                            @click="
                            chooseColor('backgroundColor', color)
                        " />

                    <label class="custom-color">
                        <span>Egen farve</span>

                        <input type="color"
                               aria-label="Vælg baggrundsfarve"
                               :value="backgroundColor ?? '#FFFFFF'"
                               @input="
                                chooseColor(
                                    'backgroundColor',
                                    $event.target.value
                                )
                            " />
                    </label>
                </div>
            </div>

            <!-- TEKSTFARVE -->
            <div class="design-field">
                <span class="design-label">
                    Tekstfarve
                </span>

                <div class="swatches">
                    <button type="button"
                            class="auto-swatch"
                            :class="{
                            selected: textColor === null
                        }"
                            :aria-pressed="textColor === null"
                            @click="chooseColor('textColor', null)">
                        Standard
                    </button>

                    <button v-for="color in textPresets"
                            :key="color"
                            type="button"
                            class="swatch"
                            :style="{ backgroundColor: color }"
                            :class="{
                            selected: textColor === color
                        }"
                            :aria-label="`Tekstfarve ${color}`"
                            :aria-pressed="textColor === color"
                            @click="chooseColor('textColor', color)" />

                    <label class="custom-color">
                        <span>Egen farve</span>

                        <input type="color"
                               aria-label="Vælg tekstfarve"
                               :value="textColor ?? '#191919'"
                               @input="
                                chooseColor(
                                    'textColor',
                                    $event.target.value
                                )
                            " />
                    </label>
                </div>
            </div>

            <!-- NULSTIL -->
            <button type="button"
                    class="reset-button"
                    @click="reset">
                Nulstil farver
            </button>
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

    .design-fields {
        display: grid;
        gap: 17px;
        padding: 16px;
    }

    .design-field {
        display: grid;
        gap: 9px;
    }

    .design-label {
        font-size: 12px;
        font-weight: 750;
        color: var(--huset-text, #191919);
    }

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

    .auto-swatch,
    .reset-button {
        padding: 8px 10px;
        border: 1px solid var(--huset-border, #dedbd3);
        border-radius: 10px;
        background: #fff;
        color: #191919;
        font: inherit;
        font-size: 12px;
        cursor: pointer;
    }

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

    .reset-button {
        justify-self: start;
    }

    button:focus-visible,
    input:focus-visible,
    summary:focus-visible {
        outline: 2px solid #242321;
        outline-offset: 3px;
    }
</style>
