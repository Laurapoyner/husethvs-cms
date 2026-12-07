import { ObjectId } from 'mongodb'
import { getDatabase } from '../../../utils/mongodb.js'
import { requireAdmin } from '../../../utils/requireAdmin.js'

import {
    CTA_SECTION_TYPES,
    isValidCta
} from '#shared/sectionCta.js'

const allowedSectionTypes = [
    'hero',
    'imageText',
    'text',
    'openingHours',
    'contact',
    'gallery'
]

const allowedGalleryLayouts = [
    'grid',
    'masonry'
]

const days = [
    'Mandag',
    'Tirsdag',
    'Onsdag',
    'Torsdag',
    'Fredag',
    'Lørdag',
    'Søndag'
]

const defaultImagePosition = () => ({
    x: 50,
    y: 50,
    zoom: 100
})

// Validerer billedplacering.
function validImagePosition(position) {
    return (
        !!position &&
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

// Validerer desktop- og mobilindstillinger.
function validImageSettings(settings) {
    if (settings == null) return true

    if (
        typeof settings !== 'object' ||
        Array.isArray(settings)
    ) {
        return false
    }

    return (
        validImagePosition(
            settings.desktop ?? defaultImagePosition()
        ) &&
        (
            settings.mobile == null ||
            validImagePosition(settings.mobile)
        )
    )
}

// Validerer åbningstider.
function validHours(hours) {
    const time = /^([01]\d|2[0-5]):[0-5]\d$/

    // Timer skal ligge mellem 00 og 23.
    const validTime = value =>
        typeof value === 'string' &&
        time.test(value) &&
        Number(value.slice(0, 2)) <= 23

    return (
        Array.isArray(hours) &&
        hours.length === 7 &&
        hours.every((day, i) =>
            day &&
            typeof day === 'object' &&
            day.name === days[i] &&
            typeof day.closed === 'boolean' &&
            validTime(day.open) &&
            validTime(day.close) &&
            (
                day.closed ||
                day.open < day.close
            )
        )
    )
}

// Validerer kontaktoplysninger.
function validContact(contact) {
    const limits = {
        storeName: 200,
        address: 300,
        postalCode: 30,
        city: 100,
        phone: 50,
        email: 254
    }

    return (
        !!contact &&
        typeof contact === 'object' &&
        !Array.isArray(contact) &&
        Object.entries(limits).every(
            ([key, max]) =>
                typeof contact[key] === 'string' &&
                contact[key].length <= max
        )
    )
}

// Validerer billedgalleriet.
function validImages(images) {
    return (
        Array.isArray(images) &&
        images.length <= 30 &&
        images.every(image =>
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
        ) &&
        new Set(
            images.map(image => image.id)
        ).size === images.length
    )
}

// Validerer design.
function validDesign(design) {
    if (design == null) return true

    if (
        typeof design !== 'object' ||
        Array.isArray(design)
    ) {
        return false
    }

    const validColor = value =>
        value == null ||
        (
            typeof value === 'string' &&
            /^#[0-9a-fA-F]{6}$/.test(value)
        )

    return (
        validColor(design.backgroundColor) &&
        validColor(design.textColor) &&
        (
            design.radius == null ||
            [0, 14, 18, 22, 28].includes(design.radius)
        )
    )
}

// Validerer alle modultyper.
function validSection(section) {
    if (
        !section ||
        typeof section !== 'object' ||
        Array.isArray(section) ||
        typeof section.id !== 'string' ||
        !section.id ||
        section.id.length > 100 ||
        !allowedSectionTypes.includes(section.type) ||
        typeof section.title !== 'string' ||
        section.title.length > 200 ||
        typeof section.text !== 'string' ||
        section.text.length > 10000 ||
        (
            section.image !== undefined &&
            (
                typeof section.image !== 'string' ||
                section.image.length > 2000
            )
        ) ||
        (
            section.imagePosition !== undefined &&
            !['left', 'right'].includes(
                section.imagePosition
            )
        ) ||
        !validImageSettings(section.imageSettings) ||
        !validDesign(section.design)
    ) {
        return false
    }

    // Knapper må kun gemmes på understøttede moduler.
    if (
        section.cta != null &&
        (
            !CTA_SECTION_TYPES.includes(section.type) ||
            !isValidCta(section.cta)
        )
    ) {
        return false
    }

    // Validerer valg af virksomhedsoplysninger.
    const validSource =
        section.useBusinessDefaults == null ||
        typeof section.useBusinessDefaults === 'boolean'

    if (section.type === 'openingHours') {
        return validSource &&
            validHours(section.hours)
    }

    if (section.type === 'contact') {
        return validSource &&
            validContact(section.contact)
    }

    if (section.type === 'gallery') {
        return (
            validImages(section.images) &&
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

// Klargør moduldata til MongoDB.
function prepareSection(section) {
    const data = {
        id: section.id,
        type: section.type,
        title: section.title,
        text: section.text
    }

    // Gemmer knappens indstillinger.
    if (CTA_SECTION_TYPES.includes(section.type)) {
        data.cta = section.cta == null
            ? null
            : {
                text: section.cta.text.trim(),
                linkType: section.cta.linkType,
                target: section.cta.target.trim(),
                variant: section.cta.variant
            }
    }

    // Gemmer designindstillinger.
    if (section.design != null) {
        data.design = {
            backgroundColor:
                section.design.backgroundColor ?? null,

            textColor:
                section.design.textColor ?? null,

            radius:
                section.design.radius ?? null
        }
    }

    // Hero og Billede og tekst.
    if (
        section.type === 'hero' ||
        section.type === 'imageText'
    ) {
        data.image = section.image ?? ''

        data.imagePosition =
            section.imagePosition ?? 'left'

        if (section.imageSettings != null) {
            data.imageSettings = {
                desktop: {
                    ...defaultImagePosition(),
                    ...(section.imageSettings.desktop ?? {})
                },

                mobile:
                    section.imageSettings.mobile ?? null
            }
        }
    }

    // Åbningstider.
    if (section.type === 'openingHours') {
        data.useBusinessDefaults =
            section.useBusinessDefaults === true

        data.hours = section.hours.map(
            ({ name, open, close, closed }) => ({
                name,
                open,
                close,
                closed
            })
        )
    }

    // Kontakt.
    if (section.type === 'contact') {
        data.useBusinessDefaults =
            section.useBusinessDefaults === true

        const {
            storeName,
            address,
            postalCode,
            city,
            phone,
            email
        } = section.contact

        data.contact = {
            storeName,
            address,
            postalCode,
            city,
            phone,
            email
        }
    }

    // Galleri.
    if (section.type === 'gallery') {
        data.images = section.images.map(
            ({ id, url, alt }) => ({
                id,
                url,
                alt
            })
        )

        data.galleryLayout =
            section.galleryLayout

        data.galleryColumns =
            section.galleryColumns
    }

    return data
}

export default defineEventHandler(async event => {

    // Kun administratorer må gemme.
    await requireAdmin(event)

    const id = getRouterParam(event, 'id')

    if (!id || !ObjectId.isValid(id)) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Ugyldigt side-ID'
        })
    }

    const body = await readBody(event)

    const title =
        typeof body?.title === 'string'
            ? body.title.trim()
            : ''

    const slug =
        typeof body?.slug === 'string'
            ? body.slug.trim()
            : ''

    // Validerer sidens titel og URL.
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

    if (
        typeof body?.showInNavigation !== 'boolean'
    ) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Ugyldig navigationsindstilling'
        })
    }

    const sections = body?.sections

    if (
        !Array.isArray(sections) ||
        sections.length > 50
    ) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Ugyldige indholdsmoduler'
        })
    }

    // Validerer alle moduler.
    if (
        !sections.every(validSection) ||
        new Set(
            sections.map(section => section?.id)
        ).size !== sections.length
    ) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Et eller flere moduler er ugyldige'
        })
    }

    const db = await getDatabase()
    const pages = db.collection('pages')
    const pageId = new ObjectId(id)

    // Forhindrer to sider i at bruge samme URL.
    const duplicate = await pages.findOne({
        slug,
        _id: {
            $ne: pageId
        }
    })

    if (duplicate) {
        throw createError({
            statusCode: 409,
            statusMessage: 'URL findes allerede'
        })
    }

    // Gemmer siden og dens indholdsmoduler.
    const result = await pages.updateOne(
        {
            _id: pageId
        },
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