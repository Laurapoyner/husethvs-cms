// Fælles matematiske hjælpefunktioner til billedplacering.
// Genbruger samme dataformat som ImagePositionEditor og PositionedImage.
export const DEFAULT_IMAGE_POSITION = Object.freeze({ x: 50, y: 50, zoom: 100 })

export function clamp(value, min, max) {
    const number = Number(value)
    return Number.isFinite(number)
        ? Math.min(max, Math.max(min, number))
        : min
}

export function normalizeImagePosition(value = {}) {
    return {
        x: clamp(value?.x ?? 50, 0, 100),
        y: clamp(value?.y ?? 50, 0, 100),
        zoom: clamp(value?.zoom ?? 100, 100, 200)
    }
}

export function updateImagePosition(current, changes) {
    return normalizeImagePosition({
        ...normalizeImagePosition(current),
        ...(changes ?? {})
    })
}

export function resetImagePosition() {
    return { ...DEFAULT_IMAGE_POSITION }
}
