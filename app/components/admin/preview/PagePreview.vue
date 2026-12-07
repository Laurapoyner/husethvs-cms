<script setup>
    import { ref, computed } from 'vue'
    import Draggable from 'vuedraggable'

    import SectionRenderer from '~/components/sections/SectionRenderer.vue'
    import { siteFontOptions as fonts } from '#shared/siteFonts.js'

    const props = defineProps({
        sections: {
            type: Array,
            default: () => []
        },
        selectedId: {
            type: String,
            default: null
        }
    })

    const emit = defineEmits([
        'select',
        'update:sections',
        'reorder'
    ])

    const device = ref('desktop')

    // Hjemmesidens globale designindstillinger.
    const { data: siteSettings } = await useFetch(
        '/api/site-settings'
    )

    const previewFont = computed(() =>
        fonts[siteSettings.value?.typography?.fontFamily]
        ?? fonts.system
    )

    // Anvender hjemmesidens farver og skrifttype.
    const previewStyles = computed(() => {
        const colors = siteSettings.value?.colors ?? {}

        return {
            '--site-primary':
                colors.primary ?? '#242321',

            '--site-background':
                colors.background ?? '#FFFFFF',

            '--site-text':
                colors.text ?? '#222222',

            '--site-surface':
                colors.surface ?? '#F6F4EF',

            '--site-font': previewFont.value
        }
    })

    // Billedets standardplacering.
    const defaultPosition = () => ({
        x: 50,
        y: 50,
        zoom: 100
    })

    const selectedSection = computed(() =>
        props.sections.find(
            section => section.id === props.selectedId
        )
    )

    const selectedImageSection = computed(() => {
        const section = selectedSection.value

        if (
            section?.type !== 'hero' &&
            section?.type !== 'imageText'
        ) {
            return null
        }

        return section.image ? section : null
    })

    const currentSettings = computed(() => {
        const settings =
            selectedImageSection.value?.imageSettings

        const desktop = {
            ...defaultPosition(),
            ...(settings?.desktop ?? {})
        }

        if (device.value === 'mobile' && settings?.mobile) {
            return {
                ...desktop,
                ...settings.mobile
            }
        }

        return desktop
    })

    const mobileIsCustom = computed(() =>
        selectedImageSection.value?.imageSettings?.mobile != null
    )

    function updateSections(newSections) {
        emit('update:sections', newSections)
    }

    // Opdaterer billedets placering i modullisten.
    function updateImageSettings(id, settings) {
        emit(
            'update:sections',
            props.sections.map(section =>
                section.id === id
                    ? { ...section, imageSettings: settings }
                    : section
            )
        )
    }

    function updatePosition(changes) {
        const section = selectedImageSection.value

        if (!section) return

        if (
            device.value === 'mobile' &&
            !mobileIsCustom.value
        ) {
            return
        }

        const desktop = {
            ...defaultPosition(),
            ...(section.imageSettings?.desktop ?? {})
        }

        const updated = {
            ...currentSettings.value,
            ...changes
        }

        updateImageSettings(section.id, {
            desktop: device.value === 'desktop'
                ? updated
                : desktop,

            mobile: device.value === 'mobile'
                ? updated
                : section.imageSettings?.mobile ?? null
        })
    }

    function enableMobile() {
        const section = selectedImageSection.value

        if (!section) return

        updateImageSettings(section.id, {
            desktop: {
                ...defaultPosition(),
                ...(section.imageSettings?.desktop ?? {})
            },
            mobile: { ...currentSettings.value }
        })
    }

    function inheritDesktop() {
        const section = selectedImageSection.value

        if (!section) return

        updateImageSettings(section.id, {
            desktop: {
                ...defaultPosition(),
                ...(section.imageSettings?.desktop ?? {})
            },
            mobile: null
        })
    }

    function resetPosition() {
        updatePosition(defaultPosition())
    }
</script>

<template>
    <div class="preview-editor">

        <!-- COMPUTER OG MOBIL -->
        <div class="preview-toolbar">

            <div class="device-buttons"
                 role="group"
                 aria-label="Vælg forhåndsvisning">

                <button type="button"
                        :class="{ active: device === 'desktop' }"
                        :aria-pressed="device === 'desktop'"
                        @click="device = 'desktop'">

                    Computer

                </button>

                <button type="button"
                        :class="{ active: device === 'mobile' }"
                        :aria-pressed="device === 'mobile'"
                        @click="device = 'mobile'">

                    Mobil

                </button>

            </div>

            <span class="toolbar-hint">

                Klik på et modul for at redigere det

            </span>

        </div>

        <!-- BILLEDREDIGERING -->
        <div v-if="selectedImageSection"
             class="image-toolbar">

            <div class="toolbar-top">

                <strong>Billedplacering</strong>

                <button v-if="device === 'mobile' && !mobileIsCustom"
                        type="button"
                        class="small-button"
                        @click="enableMobile">

                    Tilpas til mobil

                </button>

                <button v-else-if="device === 'mobile'"
                        type="button"
                        class="small-button"
                        @click="inheritDesktop">

                    Brug computerens placering

                </button>

            </div>

            <div class="zoom-row">

                <label for="preview-image-zoom">

                    Zoom: {{ currentSettings.zoom }}%

                </label>

                <input id="preview-image-zoom"
                       type="range"
                       min="100"
                       max="200"
                       step="5"
                       :value="currentSettings.zoom"
                       :disabled="
                            device === 'mobile' && !mobileIsCustom
                       "
                       @input="
                            updatePosition({
                                zoom: Number($event.target.value)
                            })
                       " />

                <button type="button"
                        class="small-button"
                        :disabled="
                            device === 'mobile' && !mobileIsCustom
                        "
                        @click="resetPosition">

                    Nulstil

                </button>

            </div>

            <p v-if="device === 'mobile' && !mobileIsCustom"
               class="toolbar-help">

                Mobil arver computerens beskæring.
                Klik på Tilpas til mobil for at ændre den.

            </p>

            <p v-else class="toolbar-help">

                Træk i billedet for at flytte det.
                Zoom ind, hvis der ikke er plads.

            </p>

        </div>

        <!-- FORHÅNDSVISNING -->
        <div class="preview-stage"
             :style="previewStyles">

            <ClientOnly>

                <Draggable :model-value="sections"
                           item-key="id"
                           tag="div"
                           class="page-preview"
                           :class="{
                               'page-preview--mobile':
                                   device === 'mobile'
                           }"
                           handle=".drag-handle"
                           ghost-class="drag-ghost"
                           chosen-class="drag-chosen"
                           :animation="200"
                           :force-fallback="true"
                           :touch-start-threshold="5"
                           @update:model-value="updateSections"
                           @change="emit('reorder')">

                    <template #item="{ element: section, index }">

                        <div class="preview-section"
                             :class="{
                                 'preview-section--selected':
                                     selectedId === section.id
                             }">

                            <!-- FLYT MODUL -->
                            <button type="button"
                                    class="drag-handle"
                                    :aria-label="`Træk modul ${index + 1}`"
                                    title="Træk for at flytte modulet"
                                    @click.stop>

                                <span aria-hidden="true">⠿</span>

                            </button>

                            <!-- MODULINDHOLD -->
                            <div class="preview-content"
                                 tabindex="0"
                                 :aria-label="`Vælg modul ${index + 1}`"
                                 @click="emit('select', section.id)"
                                 @keydown.enter.prevent="
                                     emit('select', section.id)
                                 "
                                 @keydown.space.prevent="
                                     emit('select', section.id)
                                 ">

                                <SectionRenderer :sections="[section]"
                                                 :editable="true"
                                                 :device="device"
                                                 @select="
                                        emit('select', $event)
                                    "
                                                 @update:image-settings="
                                        updateImageSettings
                                    " />

                            </div>

                        </div>

                    </template>

                </Draggable>

                <template #fallback>

                    <div class="page-preview"
                         :class="{
                             'page-preview--mobile':
                                 device === 'mobile'
                         }">

                        <SectionRenderer :sections="sections"
                                         :device="device" />

                    </div>

                </template>

            </ClientOnly>

        </div>

    </div>
</template>

<style scoped>
    .preview-editor {
        width: 100%;
    }

    /* Værktøjslinje */

    .preview-toolbar {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
        padding: 12px;
        border-bottom: 1px solid var(--huset-border, #dedbd3);
        background: var(--huset-bg, #f6f4ef);
    }

    /* Computer og mobil */

    .device-buttons {
        display: flex;
        align-items: center;
        gap: 5px;
        padding: 5px;
        background: var(--huset-surface-soft, #eeece6);
        border: 1px solid var(--huset-border, #dedbd3);
        border-radius: 16px;
    }

        .device-buttons button {
            min-height: 40px;
            padding: 0 16px;
            border: none;
            border-radius: 12px;
            background: transparent;
            color: var(--huset-text, #191919) !important;
            font: inherit;
            font-size: 13px;
            font-weight: 700;
            cursor: pointer;
            transition: background-color .15s ease, color .15s ease;
        }

            .device-buttons button.active {
                background: var(--huset-dark, #242321) !important;
                color: #ffffff !important;
                font-weight: 800;
            }

            .device-buttons button:not(.active):hover {
                background: #ffffff;
                color: #191919 !important;
            }

    .toolbar-hint {
        font-size: 12px;
        color: var(--huset-text-soft, #72706a);
    }

    /* Billedindstillinger */

    .image-toolbar {
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding: 12px 16px;
        background: #f4f2ee;
        border-bottom: 1px solid var(--huset-border, #dedbd3);
    }

    .toolbar-top,
    .zoom-row {
        display: flex;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
    }

    .toolbar-top {
        justify-content: space-between;
    }

        .toolbar-top strong {
            font-size: 13px;
            color: var(--huset-text, #191919);
        }

    .zoom-row label {
        min-width: 85px;
        font-size: 12px;
        color: var(--huset-text, #191919);
    }

    .zoom-row input {
        flex: 1;
        min-width: 110px;
        accent-color: var(--huset-dark, #242321);
    }

    /* Knapper */

    .small-button {
        padding: 7px 12px;
        border: 1px solid var(--huset-border, #dedbd3);
        border-radius: 12px;
        background: #ffffff;
        color: var(--huset-text, #191919);
        font: inherit;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
    }

        .small-button:hover:not(:disabled) {
            background: var(--huset-surface-soft, #eeece6);
        }

        .small-button:disabled {
            opacity: .5;
            cursor: not-allowed;
        }

    .toolbar-help {
        margin: 0;
        font-size: 12px;
        color: var(--huset-text-soft, #72706a);
    }

    /* Forhåndsvisning */

    .preview-stage {
        padding: 12px;
        background: var(--huset-surface-soft, #eeece6);
        overflow-x: auto;
    }

    .page-preview {
        width: 100%;
        min-width: 0;
        margin: 0 auto;
        background: var(--site-background);
        color: var(--site-text);
        font-family: var(--site-font);
        box-shadow: 0 2px 12px rgba(0, 0, 0, .06);
        /* Designvariabler til indholdsmoduler. */
        --color-primary: var(--site-primary);
        --color-background: var(--site-background);
        --color-text: var(--site-text);
        --color-light: var(--site-surface);
        --font-primary: var(--site-font);
    }

    .page-preview--mobile {
        width: 375px;
        max-width: 100%;
    }

    .preview-section {
        position: relative;
        outline: 2px solid transparent;
        outline-offset: -2px;
    }

        .preview-section:hover,
        .preview-section:focus-within {
            outline-color: #444;
        }

    .preview-section--selected {
        outline: 3px solid #242321;
        outline-offset: -3px;
    }

    .preview-content {
        outline: none;
        font-family: inherit;
    }

        /* Formularfelter i indholdsmoduler */

        .preview-content :deep(button),
        .preview-content :deep(input),
        .preview-content :deep(select),
        .preview-content :deep(textarea) {
            font-family: inherit;
        }

    /* Flyt moduler */

    .drag-handle {
        position: absolute;
        z-index: 20;
        top: 12px;
        right: 12px;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 38px;
        height: 38px;
        padding: 0;
        background: var(--huset-dark, #242321);
        color: white;
        border: 1px solid white;
        border-radius: 10px;
        font-family: Inter, Arial, sans-serif;
        font-size: 24px;
        cursor: grab;
        touch-action: none;
        user-select: none;
    }

        .drag-handle:active {
            cursor: grabbing;
        }

        /* Tilgængelighed */

        .device-buttons button:focus-visible,
        .small-button:focus-visible,
        .drag-handle:focus-visible {
            outline: 2px solid #242321;
            outline-offset: 3px;
        }

    .drag-ghost {
        opacity: .35;
        background: #e8e8e8;
    }

    .drag-chosen {
        cursor: grabbing;
    }

    /* Mobil */

    @media (max-width: 600px) {
        .preview-stage {
            padding: 8px;
        }

        .drag-handle {
            top: 8px;
            right: 8px;
        }
    }
</style>