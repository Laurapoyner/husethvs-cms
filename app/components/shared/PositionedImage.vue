
<script setup>
    import {
        ref,
        computed,
        onMounted,
        onUnmounted,
        watch
    } from 'vue'

    const props = defineProps({
        src: { type: String, default: '' },
        alt: { type: String, default: '' },
        modelValue: {
            type: Object,
            default: () => ({})
        },
        device: {
            type: String,
            default: 'auto'
        },
        editable: {
            type: Boolean,
            default: false
        }
    })

    const emit = defineEmits([
        'update:modelValue',
        'select'
    ])

    const frame = ref(null)
    const imageElement = ref(null)
    const frameWidth = ref(0)
    const frameHeight = ref(0)
    const imageWidth = ref(0)
    const imageHeight = ref(0)
    const screenIsMobile = ref(false)
    const dragging = ref(false)

    let resizeObserver
    let mediaQuery
    let pointerStart = null

    const defaultPosition = () => ({
        x: 50,
        y: 50,
        zoom: 100
    })

    const activeDevice = computed(() => {
        if (props.device !== 'auto') return props.device
        return screenIsMobile.value ? 'mobile' : 'desktop'
    })

    const desktop = computed(() => ({
        ...defaultPosition(),
        ...(props.modelValue?.desktop ?? {})
    }))

    const position = computed(() => {
        if (
            activeDevice.value === 'mobile' &&
            props.modelValue?.mobile
        ) {
            return {
                ...desktop.value,
                ...props.modelValue.mobile
            }
        }

        return desktop.value
    })

    // Beregn billedets størrelse i forhold til rammen
    const geometry = computed(() => {
        if (
            !frameWidth.value ||
            !frameHeight.value ||
            !imageWidth.value ||
            !imageHeight.value
        ) {
            return null
        }

        const cover = Math.max(
            frameWidth.value / imageWidth.value,
            frameHeight.value / imageHeight.value
        )

        const scale = cover * position.value.zoom / 100

        const width = imageWidth.value * scale
        const height = imageHeight.value * scale

        return {
            width,
            height,
            overflowX: Math.max(0, width - frameWidth.value),
            overflowY: Math.max(0, height - frameHeight.value)
        }
    })

    // Billedet vises først med den korrekte placering
    const imageReady = computed(() => geometry.value !== null)

    const imageStyle = computed(() => {
        if (!geometry.value) {
            return {
                width: '100%',
                height: '100%',
                objectFit: 'cover'
            }
        }

        return {
            width: `${geometry.value.width}px`,
            height: `${geometry.value.height}px`,
            left: `${-geometry.value.overflowX * position.value.x / 100
                }px`,
            top: `${-geometry.value.overflowY * position.value.y / 100
                }px`
        }
    })

    const canEdit = computed(() =>
        props.editable &&
        (
            activeDevice.value === 'desktop' ||
            props.modelValue?.mobile != null
        )
    )

    function clamp(value, min, max) {
        return Math.min(max, Math.max(min, value))
    }

    function updatePosition(changes) {
        if (!canEdit.value) return

        const updated = {
            ...position.value,
            ...changes
        }

        emit('update:modelValue', {
            ...props.modelValue,
            desktop: activeDevice.value === 'desktop'
                ? updated
                : desktop.value,
            mobile: activeDevice.value === 'mobile'
                ? updated
                : props.modelValue?.mobile ?? null
        })
    }

    function startDrag(event) {
        if (!canEdit.value || !geometry.value) return

        if (
            event.pointerType === 'mouse' &&
            event.button !== 0
        ) {
            return
        }

        emit('select')

        pointerStart = {
            id: event.pointerId,
            x: event.clientX,
            y: event.clientY,
            positionX: position.value.x,
            positionY: position.value.y
        }

        dragging.value = true
        event.currentTarget.setPointerCapture(event.pointerId)
        event.preventDefault()
    }

    function moveDrag(event) {
        if (!dragging.value || !pointerStart || !geometry.value) {
            return
        }

        if (event.pointerId !== pointerStart.id) return

        // Tilpasser bevægelsen til billedets visuelle skalering.
        const rect = frame.value?.getBoundingClientRect()

        const scaleX =
            rect && frameWidth.value > 0
                ? rect.width / frameWidth.value || 1
                : 1

        const scaleY =
            rect && frameHeight.value > 0
                ? rect.height / frameHeight.value || 1
                : 1

        const deltaX =
            (event.clientX - pointerStart.x) / scaleX

        const deltaY =
            (event.clientY - pointerStart.y) / scaleY

        const x = geometry.value.overflowX > 0
            ? clamp(
                pointerStart.positionX -
                deltaX / geometry.value.overflowX * 100,
                0,
                100
            )
            : 50

        const y = geometry.value.overflowY > 0
            ? clamp(
                pointerStart.positionY -
                deltaY / geometry.value.overflowY * 100,
                0,
                100
            )
            : 50

        updatePosition({
            x: Math.round(x),
            y: Math.round(y)
        })
    }

    function stopDrag() {
        dragging.value = false
        pointerStart = null
    }

    function onImageLoad(event) {
        imageWidth.value = event.target.naturalWidth
        imageHeight.value = event.target.naturalHeight
    }

    function measureFrame() {
        if (!frame.value) return

        frameWidth.value = frame.value.clientWidth
        frameHeight.value = frame.value.clientHeight
    }

    function updateScreen() {
        screenIsMobile.value = mediaQuery?.matches ?? false
    }

    watch(() => props.src, () => {
        imageWidth.value = 0
        imageHeight.value = 0
    })

    onMounted(() => {
        measureFrame()

        // Håndter billeder, som allerede er indlæst fra cache
        if (
            imageElement.value?.complete &&
            imageElement.value.naturalWidth > 0
        ) {
            onImageLoad({ target: imageElement.value })
        }

        if (typeof ResizeObserver !== 'undefined') {
            resizeObserver = new ResizeObserver(measureFrame)

            if (frame.value) {
                resizeObserver.observe(frame.value)
            }
        }

        mediaQuery = window.matchMedia('(max-width: 768px)')
        updateScreen()
        mediaQuery.addEventListener('change', updateScreen)
    })

    onUnmounted(() => {
        resizeObserver?.disconnect()
        mediaQuery?.removeEventListener('change', updateScreen)
    })
</script>

<template>
    <div ref="frame"
         class="positioned-image"
         :class="{
            'positioned-image--editable': canEdit,
            'positioned-image--dragging': dragging
        }"
         @pointerdown="startDrag"
         @pointermove="moveDrag"
         @pointerup="stopDrag"
         @pointercancel="stopDrag"
         @lostpointercapture="stopDrag">
        <img v-if="src"
             ref="imageElement"
             :src="src"
             :alt="alt"
             :style="imageStyle"
             :class="{ 'image-ready': imageReady }"
             draggable="false"
             @load="onImageLoad" />

        <div v-if="canEdit"
             class="edit-indicator"
             aria-hidden="true">
            Træk for at placere billedet
        </div>
    </div>
</template>

<style scoped>
    .positioned-image {
        position: absolute;
        inset: 0;
        overflow: hidden;
        background: #e5e5e5;
    }

        .positioned-image img {
            position: absolute;
            display: block;
            max-width: none;
            object-fit: fill;
            user-select: none;
            pointer-events: none;
            /* Skjul billedet indtil placeringen er beregnet */
            opacity: 0;
            transition: opacity 0.12s ease;
        }

            /* Vis først billedet med korrekt størrelse og placering */
            .positioned-image img.image-ready {
                opacity: 1;
            }

    .positioned-image--editable {
        cursor: grab;
        touch-action: none;
    }

    .positioned-image--dragging {
        cursor: grabbing;
    }

    .edit-indicator {
        position: absolute;
        z-index: 2;
        left: 50%;
        bottom: 12px;
        transform: translateX(-50%);
        padding: 6px 10px;
        border-radius: 6px;
        background: rgba(25, 25, 25, .78);
        color: white;
        font-size: 12px;
        white-space: nowrap;
        pointer-events: none;
        opacity: 0;
        transition: opacity .15s ease;
    }

    .positioned-image--editable:hover .edit-indicator,
    .positioned-image--dragging .edit-indicator {
        opacity: 1;
    }

    @media (prefers-reduced-motion: reduce) {
        .positioned-image img {
            transition: none;
        }
    }
</style>
