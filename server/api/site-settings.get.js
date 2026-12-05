
import { getDatabase } from '../utils/mongodb.js'
import {
    normalizeSiteSettings
} from '../utils/siteSettings.js'

export default defineEventHandler(async () => {
    const db = await getDatabase()

    // Hent både hjemmesideindstillinger og den eksisterende virksomhedsprofil.
    const [settings, business] = await Promise.all([
        db.collection('siteSettings').findOne({ _id: 'main' }),
        db.collection('structuredData').findOne({ _id: 'main' }, {
            projection: {
                streetAddress: 1,
                postalCode: 1,
                city: 1
            }
        })
    ])

    // Vis kun en adresse, når alle nødvendige felter er udfyldt.
    const street = typeof business?.streetAddress === 'string'
        ? business.streetAddress.trim() : ''
    const postalCode = typeof business?.postalCode === 'string'
        ? business.postalCode.trim() : ''
    const city = typeof business?.city === 'string'
        ? business.city.trim() : ''

    const footerAddress = street && postalCode && city
        ? `${street}, ${postalCode} ${city}`
        : ''

    return {
        ...normalizeSiteSettings(settings ?? {}),
        footerAddress
    }
})
