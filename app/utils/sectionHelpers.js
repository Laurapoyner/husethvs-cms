
export const sectionLabels = {
    hero: 'Hero',
    imageText: 'Billede og tekst',
    text: 'Tekst',
    openingHours: 'Åbningstider',
    contact: 'Kontaktoplysninger',
    gallery: 'Billedgalleri'
}

const defaultTitles = {
    openingHours: 'Åbningstider',
    contact: 'Kontakt os',
    gallery: 'Billedgalleri'
}

export function createDefaultHours() {
    const days = [
        'Mandag', 'Tirsdag', 'Onsdag',
        'Torsdag', 'Fredag', 'Lørdag', 'Søndag'
    ]

    return days.map(name => ({
        name,
        open: '10:00',
        close: '17:00',
        closed: name === 'Søndag'
    }))
}

export function createDefaultContact() {
    return {
        storeName: '',
        address: '',
        postalCode: '',
        city: '',
        phone: '',
        email: ''
    }
}

export function createDefaultImageSettings() {
    return {
        desktop: { x: 50, y: 50, zoom: 100 },
        mobile: null
    }
}

export function normalizeImageSettings(settings) {
    const defaults = createDefaultImageSettings()

    return {
        desktop: {
            ...defaults.desktop,
            ...(settings?.desktop ?? {})
        },
        mobile: settings?.mobile
            ? {
                ...defaults.desktop,
                ...settings.mobile
            }
            : null
    }
}

export function normalizeGalleryImages(images) {
    if (!Array.isArray(images)) return []

    return images.map(image => {
        if (typeof image === 'string') {
            return {
                id: crypto.randomUUID(),
                url: image,
                alt: ''
            }
        }

        return {
            id: image.id || crypto.randomUUID(),
            url: image.url ?? '',
            alt: image.alt ?? ''
        }
    })
}

// Sikrer at et modul har de felter,
// som vores eksisterende editor forventer.
export function normalizeSection(section) {
    const result = {
        ...section,
        title: section.title ?? '',
        text: section.text ?? '',
        image: section.image ?? '',
        imagePosition: section.imagePosition ?? 'left'
    }

    if (
        section.type === 'hero' ||
        section.type === 'imageText'
    ) {
        result.imageSettings = normalizeImageSettings(
            section.imageSettings
        )
    }

    if (section.type === 'openingHours') {
        result.hours =
            section.hours ?? createDefaultHours()
    }

    if (section.type === 'contact') {
        result.contact = {
            ...createDefaultContact(),
            ...(section.contact ?? {})
        }
    }

    if (section.type === 'gallery') {
        result.images = normalizeGalleryImages(section.images)
        result.galleryLayout =
            section.galleryLayout ?? 'grid'
        result.galleryColumns =
            section.galleryColumns ?? 3
    }

    // Eksisterende designindstillinger bevares.
    if (section.design) {
        result.design = { ...section.design }
    }

    return result
}

// Opretter et nyt modul med standardværdier.
export function createSection(type) {
    if (!sectionLabels[type]) return null

    return normalizeSection({
        id: crypto.randomUUID(),
        type,
        title: defaultTitles[type] ?? '',
        text: '',
        image: '',
        imagePosition: 'left'
    })
}
