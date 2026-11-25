
import { ObjectId } from 'mongodb'
import { getDatabase } from '../../../utils/mongodb.js'
import { requireAdmin } from '../../../utils/requireAdmin.js'

// Modultyper, som CMS'et understøtter
const allowedSectionTypes = [
    'hero',
    'imageText',
    'text',
    'openingHours',
    'contact',
    'gallery'
]

const allowedImagePositions = ['left', 'right']
const allowedGalleryLayouts = ['grid', 'masonry']

const dayNames = [
    'Mandag',
    'Tirsdag',
    'Onsdag',
    'Torsdag',
    'Fredag',
    'Lørdag',
    'Søndag'
]

// Standardindstillinger til billedplacering
function defaultImagePosition() {
    return {
        x: 50,
        y: 50,
        zoom: 100
    }
}

// Kontrollerer placering og zoom
function isValidImagePosition(position) {
    return (
        position !== null &&
        typeof position === 'object' &&
        !Array.isArray(position) &&
        Number.isFinite(position.x) &&
        position.x >= 0 &&
        position.x <= 100 &&
        Number.isFinite(position.y) &&
        position.y >= 0 &&
        position.y <= 100 &&
        Number.isFinite(position.zoom) &&
        position.zoom >= 100 &&
        position.zoom <= 200
    )
}

// Kontrollerer billedindstillinger til desktop og mobil
function isValidImageSettings(settings) {
    if (settings === undefined || settings === null) {
        return true
    }

    if (
        typeof settings !== 'object' ||
        Array.isArray(settings)
    ) {
        return false
    }

    const desktop = settings.desktop ?? defaultImagePosition()

    return (
        isValidImagePosition(desktop) &&
        (
            settings.mobile === undefined ||
            settings.mobile === null ||
            isValidImagePosition(settings.mobile)
        )
    )
}

// Kontrollerer ugens åbningstider
function isValidOpeningHours(hours) {
    if (!Array.isArray(hours) || hours.length !== 7) {
        return false
    }

    const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/

    return hours.every((day, index) =>
        day &&
        typeof day === 'object' &&
        day.name === dayNames[index] &&
        typeof day.closed === 'boolean' &&
        typeof day.open === 'string' &&
        typeof day.close === 'string' &&
        timePattern.test(day.open) &&
        timePattern.test(day.close) &&
        (
            day.closed ||
            day.open < day.close
        )
    )
}

// Kontrollerer kontaktoplysninger
function isValidContact(contact) {
    if (
        !contact ||
        typeof contact !== 'object' ||
        Array.isArray(contact)
    ) {
        return false
    }

    const limits = {
        storeName: 200,
        address: 300,
        postalCode: 30,
        city: 100,
        phone: 50,
        email: 254
    }

    return Object.entries(limits).every(([key, maxLength]) =>
        typeof contact[key] === 'string' &&
        contact[key].length <= maxLength
    )
}

// Kontrollerer galleribilleder
function isValidGalleryImages(images) {
    if (!Array.isArray(images) || images.length > 30) {
        return false
    }

    const validImages = images.every(image =>
        image &&
        typeof image === 'object' &&
        typeof image.id === 'string' &&
        image.id.length > 0 &&
        image.id.length <= 100 &&
        typeof image.url === 'string' &&
        image.url.length > 0 &&
        image.url.length <= 2000 &&
        typeof image.alt === 'string' &&
        image.alt.length <= 200
    )

    const uniqueIds = new Set(
        images.map(image => image.id)
    ).size === images.length

    return validImages && uniqueIds
}

// Kontrollerer et enkelt modul
function isValidSection(section) {
    if (
        !section ||
        typeof section !== 'object' ||
        Array.isArray(section) ||
        typeof section.id !== 'string' ||
        section.id.length === 0 ||
        section.id.length > 100 ||
        !allowedSectionTypes.includes(section.type) ||
        typeof section.title !== 'string' ||
        section.title.length > 200 ||
        typeof section.text !== 'string' ||
        section.text.length > 10000
    ) {
        return false
    }

    // Fælles billedfelter
    if (
        section.image !== undefined &&
        (
            typeof section.image !== 'string' ||
            section.image.length > 2000
        )
    ) {
        return false
    }

    if (
        section.imagePosition !== undefined &&
        !allowedImagePositions.includes(section.imagePosition)
    ) {
        return false
    }

    if (!isValidImageSettings(section.imageSettings)) {
        return false
    }

    // Åbningstidsmodul
    if (section.type === 'openingHours') {
        return isValidOpeningHours(section.hours)
    }

    // Kontaktmodul
    if (section.type === 'contact') {
        return isValidContact(section.contact)
    }

    // Billedgalleri
    if (section.type === 'gallery') {
        return (
            isValidGalleryImages(section.images) &&
            allowedGalleryLayouts.includes(
                section.galleryLayout
            ) &&
            Number.isInteger(section.galleryColumns) &&
            section.galleryColumns >= 2 &&
            section.galleryColumns <= 4
        )
    }

    return true
}

// Klargør modulet til MongoDB
// Vi gemmer kun de felter, modulet har brug for
function prepareSection(section) {
    const prepared = {
        id: section.id,
        type: section.type,
        title: section.title,
        text: section.text
    }

    // Hero og Billede og tekst
    if (
        section.type === 'hero' ||
        section.type === 'imageText'
    ) {
        prepared.image = section.image ?? ''
        prepared.imagePosition =
            section.imagePosition ?? 'left'

        // Billedplacering til desktop og mobil
        if (section.imageSettings != null) {
            prepared.imageSettings = {
                desktop: {
                    ...defaultImagePosition(),
                    ...(section.imageSettings.desktop ?? {})
                },
                mobile: section.imageSettings.mobile ?? null
            }
        }
    }

    // Åbningstider
    if (section.type === 'openingHours') {
        prepared.hours = section.hours.map(day => ({
            name: day.name,
            open: day.open,
            close: day.close,
            closed: day.closed
        }))
    }

    // Kontaktoplysninger
    if (section.type === 'contact') {
        prepared.contact = {
            storeName: section.contact.storeName,
            address: section.contact.address,
            postalCode: section.contact.postalCode,
            city: section.contact.city,
            phone: section.contact.phone,
            email: section.contact.email
        }
    }

    // Billedgalleri
    if (section.type === 'gallery') {
        prepared.images = section.images.map(image => ({
            id: image.id,
            url: image.url,
            alt: image.alt
        }))

        prepared.galleryLayout = section.galleryLayout
        prepared.galleryColumns = section.galleryColumns
    }

    return prepared
}

export default defineEventHandler(async (event) => {
    // Kun administratorer må redigere sider
    await requireAdmin(event)

    const id = getRouterParam(event, 'id')

    if (!id || !ObjectId.isValid(id)) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Ugyldigt side-ID'
        })
    }

    const body = await readBody(event)

    // Validerer sidens oplysninger
    const title = typeof body?.title === 'string'
        ? body.title.trim()
        : ''

    const slug = typeof body?.slug === 'string'
        ? body.slug.trim()
        : ''

    if (
        !title ||
        title.length > 200 ||
        !/^[a-z0-9-]+$/.test(slug) ||
        slug.length > 200
    ) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Ugyldig titel eller URL'
        })
    }

    if (typeof body?.showInNavigation !== 'boolean') {
        throw createError({
            statusCode: 400,
            statusMessage: 'Ugyldig navigationsindstilling'
        })
    }

    const sections = body?.sections

    // Kontrollerer antal moduler
    if (
        !Array.isArray(sections) ||
        sections.length > 50
    ) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Ugyldige indholdsmoduler'
        })
    }

    // Kontrollerer samtlige moduler
    const validSections = sections.every(isValidSection)

    const uniqueSectionIds = new Set(
        sections.map(section => section?.id)
    ).size === sections.length

    if (!validSections || !uniqueSectionIds) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Et eller flere moduler er ugyldige'
        })
    }

    const db = await getDatabase()
    const pages = db.collection('pages')

    const pageId = new ObjectId(id)

    // Kontrollerer om URL allerede er i brug
    const existing = await pages.findOne({
        slug,
        _id: { $ne: pageId }
    })

    if (existing) {
        throw createError({
            statusCode: 409,
            statusMessage: 'URL findes allerede'
        })
    }

    // Gemmer siden og de nye moduldata
    const result = await pages.updateOne(
        { _id: pageId },
        {
            $set: {
                title,
                slug,
                showInNavigation: body.showInNavigation,
                sections: sections.map(prepareSection),
                updatedAt: new Date()
            }
        }
    )

    if (result.matchedCount === 0) {
        throw createError({
            statusCode: 404,
            statusMessage: 'Siden blev ikke fundet'
        })
    }

    return {
        success: true
    }
})
