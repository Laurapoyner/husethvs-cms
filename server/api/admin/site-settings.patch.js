
import { getDatabase } from '../../utils/mongodb.js'
import { requireAdmin } from '../../utils/requireAdmin.js'

import {
    defaultSiteSettings,
    normalizeSiteSettings,
    validateSiteSettings
} from '../../utils/siteSettings.js'

export default defineEventHandler(async (event) => {
    await requireAdmin(event)

    const body = await readBody(event)

    if (
        !body ||
        typeof body !== 'object' ||
        Array.isArray(body)
    ) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Ugyldige hjemmesideindstillinger'
        })
    }

    // Kræv de forventede feltgrupper.
    if (
        typeof body.siteName !== 'string' ||
        typeof body.logoUrl !== 'string' ||
        typeof body.faviconUrl !== 'string' ||
        !body.colors ||
        typeof body.colors !== 'object' ||
        !body.typography ||
        typeof body.typography !== 'object'
    ) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Nogle indstillinger mangler'
        })
    }

    // Gem kun felter, som CMS'et understøtter.
    const settings = normalizeSiteSettings({
        siteName: body.siteName,
        logoUrl: body.logoUrl,
        faviconUrl: body.faviconUrl,

        colors: Object.fromEntries(
            Object.keys(defaultSiteSettings.colors)
                .map(key => [key, body.colors[key]])
        ),

        typography: {
            fontFamily: body.typography.fontFamily
        }
    })

    const validationError =
        validateSiteSettings(settings)

    if (validationError) {
        throw createError({
            statusCode: 400,
            statusMessage: validationError
        })
    }

    // Gem aldrig et navn med omgivende mellemrum.
    settings.siteName = settings.siteName.trim()

    const db = await getDatabase()

    await db.collection('siteSettings').updateOne(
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
        settings
    }
})
