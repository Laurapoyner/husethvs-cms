<script setup>
    import { computed, ref } from 'vue'

    const props = defineProps({
        image: {
            type: String,
            default: ''
        },
        modelValue: {
            type: Object,
            default: () => ({})
        }
    })

    const emit = defineEmits(['update:modelValue'])

    const device = ref('desktop')
    const imageFrame = ref(null)
    const isDragging = ref(false)

    let previousX = 0
    let previousY = 0

    // Standardplacering for billeder.
    function defaultPosition() {
        return {
            x: 50,
            y: 50,
            zoom: 100
        }
    }

    // Mobil bruger computerens indstillinger som standard.
    const desktopPosition = computed(() => ({
        ...defaultPosition(),
        ...(props.modelValue?.desktop ?? {})
    }))

    const hasMobileSettings = computed(() =>
        props.modelValue?.mobile != null
    )

    const mobilePosition = computed(() =>
        hasMobileSettings.value
            ? {
                ...defaultPosition(),
                ...props.modelValue.mobile
            }
            : desktopPosition.value
    )

    // Indstillinger for den valgte skærmtype.
    const currentPosition = computed(() =>
        device.value === 'mobile'
            ? mobilePosition.value
            : desktopPosition.value
    )

    // Stil til billedets beskæring.
    const imageStyle = computed(() => ({
        objectPosition:
            `${currentPosition.value.x}% ${currentPosition.value.y}%`,

        transform:
            `scale(${currentPosition.value.zoom / 100})`
    }))

    function clamp(value, min, max) {
        return Math.min(max, Math.max(min, value))
    }

    // Opdaterer kun den valgte skærmtype.
    function updatePosition(changes) {
        const updated = {
            ...currentPosition.value,
            ...changes
        }

        emit('update:modelValue', {
            ...props.modelValue,

            desktop: desktopPosition.value,

            mobile: device.value === 'mobile'
                ? updated
                : props.modelValue?.mobile ?? null,

            ...(device.value === 'desktop'
                ? { desktop: updated }
                : {})
        })
    }

    // Aktiver separat beskæring til mobil.
    function enableMobileSettings() {
        emit('update:modelValue', {
            ...props.modelValue,
            desktop: desktopPosition.value,
            mobile: { ...desktopPosition.value }
        })
    }

    // Lad mobil bruge computerens indstillinger.
    function resetMobileSettings() {
        emit('update:modelValue', {
            ...props.modelValue,
            desktop: desktopPosition.value,
            mobile: null
        })
    }

    // Nulstil den aktuelle billedplacering.
    function resetPosition() {
        updatePosition(defaultPosition())
    }

    // Start trækning af billede.
    function startDrag(event) {
        if (!props.image || event.button > 0) return

        isDragging.value = true

        previousX = event.clientX
        previousY = event.clientY

        event.currentTarget.setPointerCapture(
            event.pointerId
        )
    }

    // Flyt billedet inden for rammen.
    function moveDrag(event) {
        if (!isDragging.value || !imageFrame.value) return

        if (
            device.value === 'mobile' &&
            !hasMobileSettings.value
        ) {
            return
        }

        const rect =
            imageFrame.value.getBoundingClientRect()

        if (!rect.width || !rect.height) return

        const deltaX = event.clientX - previousX
        const deltaY = event.clientY - previousY

        previousX = event.clientX
        previousY = event.clientY

        // Billedet følger brugerens bevægelse.
        const x = clamp(
            currentPosition.value.x -
            (deltaX / rect.width) * 100,
            0,
            100
        )

        const y = clamp(
            currentPosition.value.y -
            (deltaY / rect.height) * 100,
            0,
            100
        )

        updatePosition({
            x: Math.round(x),
            y: Math.round(y)
        })
    }

    function stopDrag() {
        isDragging.value = false
    }
</script>

<template>
    <div class="image-position-editor">

        <!-- OVERSKRIFT -->
        <div class="editor-header">

            <strong>Billedplacering</strong>

            <span>
                Træk billedet for at flytte det.
            </span>

        </div>

        <!-- COMPUTER OG MOBIL -->
        <div class="device-selector"
             role="group"
             aria-label="Vælg skærmtype">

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

        <!-- MOBILINDSTILLINGER -->
        <div v-if="device === 'mobile'"
             class="mobile-settings">

            <p v-if="!hasMobileSettings">

                Mobil bruger computerens billedplacering.

            </p>

            <AtomsBaseButton v-if="!hasMobileSettings"
                             variant="secondary"
                             class="small-button"
                             @click="enableMobileSettings">

                Tilpas til mobil

            </AtomsBaseButton>

            <AtomsBaseButton v-else
                             variant="secondary"
                             class="small-button"
                             @click="resetMobileSettings">

                Brug computerens placering

            </AtomsBaseButton>

        </div>

        <!-- INTERAKTIV BILLEDRAMME -->
        <div class="frame-container">

            <div ref="imageFrame"
                 class="image-frame"
                 :class="{
                    'image-frame--mobile':
                        device === 'mobile',

                    'image-frame--dragging':
                        isDragging
                }"
                 @pointerdown="startDrag"
                 @pointermove="moveDrag"
                 @pointerup="stopDrag"
                 @pointercancel="stopDrag"
                 @lostpointercapture="stopDrag">

                <img v-if="image"
                     :src="image"
                     :style="imageStyle"
                     alt="Forhåndsvisning af billedplacering"
                     draggable="false" />

                <span v-else class="empty-frame">

                    Vælg først et billede

                </span>

            </div>

        </div>

        <!-- BILLEDPLACERING -->
        <div v-if="image"
             class="position-controls"
             :class="{
                'position-controls--disabled':
                    device === 'mobile' &&
                    !hasMobileSettings
            }">

            <!-- VANDRET PLACERING -->
            <label class="control">

                <span>

                    Vandret placering

                    <small>
                        {{ currentPosition.x }}%
                    </small>

                </span>

                <input type="range"
                       min="0"
                       max="100"
                       step="1"
                       :value="currentPosition.x"
                       :disabled="
                        device === 'mobile' &&
                        !hasMobileSettings
                    "
                       @input="
                        updatePosition({
                            x: Number($event.target.value)
                        })
                    " />

            </label>

            <!-- LODRET PLACERING -->
            <label class="control">

                <span>

                    Lodret placering

                    <small>
                        {{ currentPosition.y }}%
                    </small>

                </span>

                <input type="range"
                       min="0"
                       max="100"
                       step="1"
                       :value="currentPosition.y"
                       :disabled="
                        device === 'mobile' &&
                        !hasMobileSettings
                    "
                       @input="
                        updatePosition({
                            y: Number($event.target.value)
                        })
                    " />

            </label>

            <!-- ZOOM -->
            <label class="control">

                <span>

                    Zoom

                    <small>
                        {{ currentPosition.zoom }}%
                    </small>

                </span>

                <input type="range"
                       min="100"
                       max="200"
                       step="5"
                       :value="currentPosition.zoom"
                       :disabled="
                        device === 'mobile' &&
                        !hasMobileSettings
                    "
                       @input="
                        updatePosition({
                            zoom: Number($event.target.value)
                        })
                    " />

            </label>

            <!-- NULSTIL -->
            <AtomsBaseButton variant="secondary"
                             class="small-button reset-button"
                             :disabled="
                    device === 'mobile' &&
                    !hasMobileSettings
                "
                             @click="resetPosition">

                Nulstil placering

            </AtomsBaseButton>

        </div>

    </div>
</template>

<style scoped>
    .image-position-editor {
        display: flex;
        flex-direction: column;
        gap: 14px;
        min-width: 0;
    }

    /* Overskrift */

    .editor-header {
        display: flex;
        flex-direction: column;
        gap: 4px;
    }

        .editor-header strong {
            font-size: 13px;
        }

        .editor-header span,
        .mobile-settings p {
            margin: 0;
            color: var(--huset-muted, #72706a);
            font-size: 12px;
            line-height: 1.5;
        }

    /* Computer og mobil */

    .device-selector {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 4px;
        padding: 4px;
        border: 1px solid var(--huset-border, #dedbd3);
        border-radius: 12px;
        background: var(--huset-surface-soft, #eeece6);
    }

        .device-selector button {
            min-height: 36px;
            padding: 8px;
            border: 0;
            border-radius: 9px;
            background: transparent;
            color: var(--huset-text, #191919);
            font: inherit;
            font-size: 12px;
            cursor: pointer;
        }

            .device-selector button.active {
                background: var(--huset-dark, #242321);
                color: #fff;
                font-weight: 700;
            }

            .device-selector button:not(.active):hover {
                background: #fff;
            }

            .device-selector button:focus-visible {
                outline: 2px solid var(--ui-focus, #2563eb);
                outline-offset: 2px;
            }

    /* Mobilindstillinger */

    .mobile-settings {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 8px;
    }

    /* Billedramme */

    .frame-container {
        display: flex;
        justify-content: center;
        padding: 12px;
        border-radius: 12px;
        background: var(--huset-surface-soft, #eeece6);
    }

    .image-frame {
        position: relative;
        width: 100%;
        aspect-ratio: 16 / 9;
        overflow: hidden;
        background: #ddd;
        border: 1px solid var(--huset-border, #dedbd3);
        border-radius: 8px;
        cursor: grab;
        touch-action: none;
        user-select: none;
    }

    .image-frame--mobile {
        width: 55%;
        aspect-ratio: 4 / 5;
    }

    .image-frame--dragging {
        cursor: grabbing;
    }

    .image-frame img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
        pointer-events: none;
        user-select: none;
        transform-origin: center;
    }

    .empty-frame {
        display: grid;
        place-items: center;
        height: 100%;
        color: var(--huset-muted, #72706a);
        font-size: 12px;
    }

    /* Redigering af billedplacering */

    .position-controls {
        display: flex;
        flex-direction: column;
        gap: 14px;
    }

    .position-controls--disabled {
        opacity: .5;
    }

    .control {
        display: flex;
        flex-direction: column;
        gap: 7px;
    }

        .control span {
            display: flex;
            justify-content: space-between;
            gap: 12px;
            font-size: 12px;
        }

        .control small {
            color: var(--huset-muted, #72706a);
        }

        .control input {
            width: 100%;
            margin: 0;
            accent-color: var(--huset-dark, #242321);
            cursor: pointer;
        }

            .control input:disabled {
                cursor: not-allowed;
            }

    /* Handlinger */

    .small-button {
        min-height: 36px;
        padding: 8px 12px;
        font-size: 12px;
    }

    .reset-button {
        align-self: flex-start;
    }
</style>