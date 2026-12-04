
import { getDatabase } from '../utils/mongodb.js'

export default defineEventHandler(async event => {
    const db = await getDatabase()

    const business = await db
        .collection('structuredData')
        .findOne({ _id: 'main', enabled: true })

    if (!business) return null

    const settings = await db
        .collection('siteSettings')
        .findOne({ _id: 'main' })

    const config = useRuntimeConfig(event)

    const baseUrl = (
        config.public.siteUrl ||
        getRequestURL(event).origin
    ).replace(/\/+$/, '')

    const schema = {
        '@context': 'https://schema.org',
        '@type': business.businessType,
        '@id': `${baseUrl}/#business`,
        name: business.name,
        url: `${baseUrl}/`
    }

    if (business.description) {
        schema.description = business.description
    }

    if (business.telephone) {
        schema.telephone = business.telephone
    }

    if (business.email) {
        schema.email = business.email
    }

    if (settings?.logoUrl) {
        // Relative billedadresser bliver absolutte.
        try {
            schema.logo = new URL(
                settings.logoUrl,
                baseUrl
            ).href
        } catch {
            // Ugyldigt logo ignoreres.
        }
    }

    if (business.businessType !== 'Organization') {
        schema.address = {
            '@type': 'PostalAddress',
            streetAddress: business.streetAddress,
            postalCode: business.postalCode,
            addressLocality: business.city,
            addressCountry: business.country
        }

        const hours = (business.openingHours || [])
            .filter(day => !day.closed)
            .map(day => ({
                '@type': 'OpeningHoursSpecification',
                dayOfWeek: `https://schema.org/${day.day}`,
                opens: day.opens,
                closes: day.closes
            }))

        if (hours.length) {
            schema.openingHoursSpecification = hours
        }
    }

    if (business.socialLinks?.length) {
        schema.sameAs = business.socialLinks
    }

    return schema
})
