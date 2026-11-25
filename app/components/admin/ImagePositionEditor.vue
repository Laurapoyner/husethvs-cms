
<script setup>import { computed, ref } from 'vue'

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

// Standardplacering for billeder
function defaultPosition() {
    return {
        x: 50,
        y: 50,
        zoom: 100
    }
}

// Mobil bruger computerens indstillinger som standard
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

// Indstillinger for den valgte skærmtype
const currentPosition = computed(() =>
    device.value === 'mobile'
        ? mobilePosition.value
        : desktopPosition.value
)

// Stil til billedets beskæring
const imageStyle = computed(() => ({
    objectPosition:
        `${currentPosition.value.x}% ${currentPosition.value.y}%`,
    transform: `scale(${currentPosition.value.zoom / 100})`
}))

function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value))
}

// Opdaterer kun den valgte skærmtype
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

// Aktiver separat beskæring til mobil
function enableMobileSettings() {
    emit('update:modelValue', {
        ...props.modelValue,
        desktop: desktopPosition.value,
        mobile: { ...desktopPosition.value }
    })
}

// Lad mobil bruge computerens indstillinger igen
function resetMobileSettings() {
    emit('update:modelValue', {
        ...props.modelValue,
        desktop: desktopPosition.value,
        mobile: null
    })
}

// Nulstil den aktuelle billedplacering
function resetPosition() {
    updatePosition(defaultPosition())
}

// Start trækning af billede
function startDrag(event) {
    if (!props.image || event.button > 0) return

    isDragging.value = true

    previousX = event.clientX
    previousY = event.clientY

    event.currentTarget.setPointerCapture(event.pointerId)
}

// Flyt billedet inden for rammen
function moveDrag(event) {
    if (!isDragging.value || !imageFrame.value) return

    if (
        device.value === 'mobile' &&
        !hasMobileSettings.value
    ) {
        return
    }

    const rect = imageFrame.value.getBoundingClientRect()

    if (!rect.width || !rect.height) return

    const deltaX = event.clientX - previousX
    const deltaY = event.clientY - previousY

    previousX = event.clientX
    previousY = event.clientY

    // Modsat retning af object-position:
    // Når musen flyttes mod højre, følger billedet med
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
}</script>

<template>
    <div class="image-position-editor">

        <div class="editor-header">
            <strong>Billedplacering</strong>
            <span>Træk billedet for at flytte det</span>
        </div>

        <!-- Valg mellem computer og mobil -->
        <div class="device-selector">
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

        <!-- Indstillinger til mobil -->
        <div v-if="device === 'mobile'" class="mobile-settings">
            <p v-if="!hasMobileSettings">
                Mobil bruger computerens billedplacering.
            </p>

            <button v-if="!hasMobileSettings"
                    type="button"
                    class="small-button"
                    @click="enableMobileSettings">
                Tilpas til mobil
            </button>

            <button v-else
                    type="button"
                    class="small-button"
                    @click="resetMobileSettings">
                Brug computerens placering
            </button>
        </div>

        <!-- Interaktiv billedramme -->
        <div class="frame-container">
            <div ref="imageFrame"
                 class="image-frame"
                 :class="{
                    'image-frame--mobile': device === 'mobile',
                    'image-frame--dragging': isDragging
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

        <!-- Redigeringsfelter -->
        <div v-if="image"
             class="position-controls"
             :class="{
                'position-controls--disabled':
                    device === 'mobile' && !hasMobileSettings
            }">
            <label class="control">
                <span>
                    Vandret placering
                    <small>{{ currentPosition.x }}%</small>
                </span>

                <input type="range"
                       min="0"
                       max="100"
                       step="1"
                       :value="currentPosition.x"
                       :disabled="
                        device === 'mobile' && !hasMobileSettings
                    "
                       @input="
                        updatePosition({
                            x: Number($event.target.value)
                        })
                    " />
            </label>

            <label class="control">
                <span>
                    Lodret placering
                    <small>{{ currentPosition.y }}%</small>
                </span>

                <input type="range"
                       min="0"
                       max="100"
                       step="1"
                       :value="currentPosition.y"
                       :disabled="
                        device === 'mobile' && !hasMobileSettings
                    "
                       @input="
                        updatePosition({
                            y: Number($event.target.value)
                        })
                    " />
            </label>

            <label class="control">
                <span>
                    Zoom
                    <small>{{ currentPosition.zoom }}%</small>
                </span>

                <input type="range"
                       min="100"
                       max="200"
                       step="5"
                       :value="currentPosition.zoom"
                       :disabled="
                        device === 'mobile' && !hasMobileSettings
                    "
                       @input="
                        updatePosition({
                            zoom: Number($event.target.value)
                        })
                    " />
            </label>

            <button type="button"
                    class="small-button reset-button"
                    :disabled="
                    device === 'mobile' && !hasMobileSettings
                "
                    @click="resetPosition">
                Nulstil placering
            </button>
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
            color: #666;
            font-size: 12px;
        }

    .device-selector {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 4px;
        padding: 4px;
        border-radius: 8px;
        background: #f1f3f5;
    }

        .device-selector button {
            padding: 8px;
            border: 0;
            border-radius: 6px;
            background: transparent;
            font: inherit;
            font-size: 12px;
            cursor: pointer;
        }

            .device-selector button.active {
                background: white;
                box-shadow: 0 1px 4px rgba(0, 0, 0, .1);
                font-weight: 600;
            }

            .device-selector button:focus-visible,
            .small-button:focus-visible {
                outline: 2px solid #2563eb;
                outline-offset: 2px;
            }

    .mobile-settings {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 8px;
    }

    .frame-container {
        display: flex;
        justify-content: center;
        padding: 12px;
        border-radius: 8px;
        background: #f1f3f5;
    }

    .image-frame {
        position: relative;
        width: 100%;
        aspect-ratio: 16 / 9;
        overflow: hidden;
        background: #ddd;
        border: 1px solid #d0d0d0;
        border-radius: 6px;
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
        color: #666;
        font-size: 12px;
    }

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
            color: #666;
        }

        .control input {
            width: 100%;
            margin: 0;
            accent-color: #303030;
            cursor: pointer;
        }

            .control input:disabled {
                cursor: not-allowed;
            }

    .small-button {
        padding: 6px 10px;
        border: 1px solid #dfe2e6;
        border-radius: 6px;
        background: #f1f3f5;
        color: #404650;
        font: inherit;
        font-size: 12px;
        cursor: pointer;
    }

        .small-button:hover:not(:disabled) {
            background: #e4e8ed;
        }

        .small-button:disabled {
            opacity: .5;
            cursor: not-allowed;
        }

    .reset-button {
        align-self: flex-start;
    }
</style>
