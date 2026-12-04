
import { getDatabase } from '../../utils/mongodb.js'
import { requireAdmin } from '../../utils/requireAdmin.js'

const types = [
    'Organization',
    'LocalBusiness',
    'Store',
    'ClothingStore',
    'Restaurant',
    'ProfessionalService'
]

const days = [
    'Monday', 'Tuesday', 'Wednesday',
    'Thursday', 'Friday', 'Saturday', 'Sunday'
]

const platforms = [
    'facebook',
    'instagram',
    'tiktok',
    'linkedin',
    'youtube',
    'pinterest',
    'x',
    'snapchat',
    'custom'
]

function invalid(message) {
    throw createError({
        statusCode: 400,
        statusMessage: message
    })
}

function text(value, maxLength, label) {
    if (
        typeof value !== 'string' ||
        value.length > maxLength
    ) {
        invalid(`${label} er ugyldigt eller for langt.`)
    }

    return value.trim()
}

function validUrl(value) {
    try {
        const url = new URL(value)

        return (
            ['https:', 'http:'].includes(url.protocol) &&
            Boolean(url.hostname)
        )
    } catch {
        return false
    }
}

function validateProfiles(profiles) {
    if (
        !Array.isArray(profiles) ||
        profiles.length > 20
    ) {
        invalid('Der må højst være 20 sociale profiler.')
    }

    const cleaned = []
    const usedPlatforms = new Set()
    const usedUrls = new Set()

    for (const profile of profiles) {
        if (
            !profile ||
            typeof profile !== 'object' ||
            Array.isArray(profile) ||
            !platforms.includes(profile.platform)
        ) {
            invalid('En social profil er ugyldig.')
        }

        const label = text(
            profile.label,
            80,
            'Profilnavn'
        )

        const url = text(
            profile.url,
            2000,
            'Profillink'
        )

        // Kun helt tomme custom-rækker kan ignoreres.
        if (
            profile.platform === 'custom' &&
            !label &&
            !url
        ) {
            continue
        }

        if (!url || !validUrl(url)) {
            invalid(
                `Linket til ${label || profile.platform} er ugyldigt.`
            )
        }

        if (profile.platform === 'custom' && !label) {
            invalid('Dine egne links skal have et navn.')
        }

        if (
            profile.platform !== 'custom' &&
            usedPlatforms.has(profile.platform)
        ) {
            invalid('Den samme platform er angivet flere gange.')
        }

        if (usedUrls.has(url)) {
            invalid('Det samme link er angivet flere gange.')
        }

        usedUrls.add(url)

        if (profile.platform !== 'custom') {
            usedPlatforms.add(profile.platform)
        }

        cleaned.push({
            platform: profile.platform,
            label,
            url
        })
    }

    return cleaned
}

export default defineEventHandler(async event => {
    await requireAdmin(event)

    const body = await readBody(event)

    if (
        !body ||
        typeof body !== 'object' ||
        Array.isArray(body)
    ) {
        invalid('Ugyldige virksomhedsoplysninger.')
    }

    if (typeof body.enabled !== 'boolean') {
        invalid('Ugyldig aktiveringsindstilling.')
    }

    if (!types.includes(body.businessType)) {
        invalid('Vælg en gyldig virksomhedstype.')
    }

    const settings = {
        enabled: body.enabled,
        businessType: body.businessType,
        name: text(body.name, 150, 'Navn'),
        description: text(body.description, 1000, 'Beskrivelse'),
        streetAddress: text(body.streetAddress, 250, 'Adresse'),
        postalCode: text(body.postalCode, 30, 'Postnummer'),
        city: text(body.city, 100, 'By'),
        country: text(body.country, 2, 'Land').toUpperCase(),
        telephone: text(body.telephone, 50, 'Telefon'),
        email: text(body.email, 254, 'E-mail')
    }

    if (!/^[A-Z]{2}$/.test(settings.country)) {
        invalid('Land skal være en landekode på to bogstaver.')
    }

    if (
        settings.email &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(settings.email)
    ) {
        invalid('E-mailadressen er ugyldig.')
    }

    if (
        settings.enabled &&
        (
            !settings.name ||
            !settings.streetAddress ||
            !settings.postalCode ||
            !settings.city
        )
    ) {
        invalid(
            'Navn, adresse, postnummer og by skal udfyldes før aktivering.'
        )
    }

    // Gem profilnavne til CMS'et.
    settings.socialProfiles = validateProfiles(
        body.socialProfiles ?? []
    )

    // Bevar formatet til den offentlige Schema.org-API.
    settings.socialLinks = settings.socialProfiles.map(
        profile => profile.url
    )

    if (
        !Array.isArray(body.openingHours) ||
        body.openingHours.length !== 7
    ) {
        invalid('Der skal være åbningstider for alle syv dage.')
    }

    const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/

    settings.openingHours = body.openingHours.map(
        (item, index) => {
            if (
                !item ||
                item.day !== days[index] ||
                typeof item.closed !== 'boolean' ||
                typeof item.opens !== 'string' ||
                typeof item.closes !== 'string' ||
                !timePattern.test(item.opens) ||
                !timePattern.test(item.closes) ||
                (!item.closed && item.opens >= item.closes)
            ) {
                invalid(`Ugyldige åbningstider for ${days[index]}.`)
            }

            return {
                day: item.day,
                closed: item.closed,
                opens: item.opens,
                closes: item.closes
            }
        }
    )

    const db = await getDatabase()

    await db.collection('structuredData').updateOne(
        { _id: 'main' },
        {
            $set: {
                ...settings,
                updatedAt: new Date()
            }
        },
        { upsert: true }
    )

    return {
        success: true,
        ...settings
    }
})
