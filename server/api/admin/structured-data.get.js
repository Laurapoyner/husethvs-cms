
import { getDatabase } from '../../utils/mongodb.js'
import { requireAdmin } from '../../utils/requireAdmin.js'

const days = [
    'Monday', 'Tuesday', 'Wednesday',
    'Thursday', 'Friday', 'Saturday', 'Sunday'
]

function defaultHours() {
    return days.map(day => ({
        day,
        closed: ['Saturday', 'Sunday'].includes(day),
        opens: '10:00',
        closes: '17:00'
    }))
}

function detectPlatform(link) {
    try {
        const hostname = new URL(link)
            .hostname.toLowerCase()
            .replace(/^www\./, '')

        const domains = {
            facebook: ['facebook.com', 'fb.com'],
            instagram: ['instagram.com'],
            tiktok: ['tiktok.com'],
            linkedin: ['linkedin.com'],
            youtube: ['youtube.com', 'youtu.be'],
            pinterest: ['pinterest.com', 'pinterest.dk'],
            x: ['x.com', 'twitter.com'],
            snapchat: ['snapchat.com']
        }

        for (const [platform, values] of Object.entries(domains)) {
            if (values.some(
                domain => hostname === domain ||
                    hostname.endsWith(`.${domain}`)
            )) {
                return platform
            }
        }
    } catch {
        // Ukendte links behandles som brugerdefinerede.
    }

    return 'custom'
}

function migrateLinks(links) {
    const profiles = []
    const usedPlatforms = new Set()

    for (const url of links || []) {
        const detected = detectPlatform(url)

        const platform =
            detected !== 'custom' && usedPlatforms.has(detected)
                ? 'custom'
                : detected

        if (platform !== 'custom') {
            usedPlatforms.add(platform)
        }

        profiles.push({
            platform,
            label: platform === 'custom' ? 'Andet link' : platform,
            url
        })
    }

    return profiles
}

export default defineEventHandler(async event => {
    await requireAdmin(event)

    const db = await getDatabase()

    const saved = await db
        .collection('structuredData')
        .findOne({ _id: 'main' })

    return {
        enabled: saved?.enabled ?? false,
        businessType: saved?.businessType ?? 'ClothingStore',
        name: saved?.name ?? '',
        description: saved?.description ?? '',
        streetAddress: saved?.streetAddress ?? '',
        postalCode: saved?.postalCode ?? '',
        city: saved?.city ?? '',
        country: saved?.country ?? 'DK',
        telephone: saved?.telephone ?? '',
        email: saved?.email ?? '',
        socialProfiles: Array.isArray(saved?.socialProfiles)
            ? saved.socialProfiles
            : migrateLinks(saved?.socialLinks),
        openingHours: saved?.openingHours ?? defaultHours()
    }
})
