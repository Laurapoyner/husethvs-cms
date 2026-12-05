
import { getDatabase } from '../utils/mongodb.js'
import { normalizeSiteSettings } from '../utils/siteSettings.js'

const weekdays = [
    ['Monday', 'Mandag'],
    ['Tuesday', 'Tirsdag'],
    ['Wednesday', 'Onsdag'],
    ['Thursday', 'Torsdag'],
    ['Friday', 'Fredag'],
    ['Saturday', 'Lørdag'],
    ['Sunday', 'Søndag']
]

export default defineEventHandler(async () => {
    const db = await getDatabase()

    const [settings, business] = await Promise.all([
        db.collection('siteSettings').findOne({ _id: 'main' }),
        db.collection('structuredData').findOne({ _id: 'main' }, {
            projection: {
                name: 1,
                streetAddress: 1,
                postalCode: 1,
                city: 1,
                telephone: 1,
                email: 1,
                openingHours: 1,
                socialProfiles: 1
            }
        })
    ])

    // Behold den eksisterende dynamiske footeradresse.
    const street = typeof business?.streetAddress === 'string'
        ? business.streetAddress.trim() : ''
    const postalCode = typeof business?.postalCode === 'string'
        ? business.postalCode.trim() : ''
    const city = typeof business?.city === 'string'
        ? business.city.trim() : ''

    const footerAddress = street && postalCode && city
        ? `${street}, ${postalCode} ${city}`
        : ''

    // Kontaktoplysninger fra virksomhedens standardprofil.
    const standardContact = {
        storeName: business?.name ?? '',
        address: street,
        postalCode,
        city,
        phone: business?.telephone ?? '',
        email: business?.email ?? ''
    }

    // Oversæt åbningstider til formatet i sidemodulerne.
    const savedHours = Array.isArray(business?.openingHours)
        ? business.openingHours
        : []

    const standardHours = savedHours.length === 7
        ? weekdays.map(([day, name]) => {
            const item = savedHours.find(value => value.day === day)
            if (!item) return null

            return {
                name,
                open: item.opens,
                close: item.closes,
                closed: item.closed
            }
        }).filter(Boolean)
        : []

    // Vis kun gemte, gyldige HTTP(S)-links fra virksomhedens profil.
    const socialProfiles = Array.isArray(business?.socialProfiles)
        ? business.socialProfiles.filter(profile => {
            if (
                typeof profile?.url !== 'string' ||
                typeof profile?.label !== 'string'
            ) return false

            try {
                const url = new URL(profile.url)
                return ['http:', 'https:'].includes(url.protocol)
            } catch {
                return false
            }
        }).map(profile => ({
            label: profile.label.trim() ||
                profile.platform ||
                'Social profil',
            url: profile.url
        }))
        : []

    return {
        ...normalizeSiteSettings(settings ?? {}),
        footerAddress,
        standardContact,
        standardHours,
        socialProfiles
    }
})
