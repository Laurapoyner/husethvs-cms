
import { getDatabase } from '../../utils/mongodb.js'
import { requireAdmin } from '../../utils/requireAdmin.js'
import {
    defaultSiteSettings,
    normalizeSiteSettings,
    validateSiteSettings
} from '../../utils/siteSettings.js'

function isPlainObject(value) {
    return (
        value !== null &&
        typeof value === 'object' &&
        !Array.isArray(value)
    )
}

export default defineEventHandler(async (event) => {
    await requireAdmin(event)

    const body = await readBody(event)

    if (!isPlainObject(body)) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Ugyldige hjemmesideindstillinger'
        })
    }

    if (
        typeof body.siteName !== 'string' ||
        typeof body.logoUrl !== 'string' ||
        typeof body.faviconUrl !== 'string' ||
        !isPlainObject(body.colors) ||
        !isPlainObject(body.typography)
    ) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Nogle indstillinger mangler'
        })
    }

    // Kontrollerer de eksisterende footerindstillinger.
    if (
        body.footer !== undefined &&
        (
            !isPlainObject(body.footer) ||
            Object.keys(body.footer).some(
                key => !(key in defaultSiteSettings.footer)
            ) ||
            Object.keys(defaultSiteSettings.footer).some(
                key => typeof body.footer[key] !== 'boolean'
            )
        )
    ) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Footerindstillingerne er ugyldige.'
        })
    }

    // Nye designindstillinger må kun indeholde kendte felter.
    for (const key of ['headerStyle', 'footerStyle']) {
        if (
            body[key] !== undefined &&
            (
                !isPlainObject(body[key]) ||
                Object.keys(body[key]).some(
                    field => !(field in defaultSiteSettings[key])
                )
            )
        ) {
            throw createError({
                statusCode: 400,
                statusMessage: `${key} er ugyldig.`
            })
        }
    }

    const db = await getDatabase()
    const collection = db.collection('siteSettings')

    const existing = await collection.findOne({ _id: 'main' })

    // Bevar tidligere indstillinger, hvis en ældre klient
    // ikke sender footer- eller designfelterne.
    const settings = normalizeSiteSettings({
        siteName: body.siteName,
        logoUrl: body.logoUrl,
        faviconUrl: body.faviconUrl,

        colors: Object.fromEntries(
            Object.keys(defaultSiteSettings.colors).map(
                key => [key, body.colors[key]]
            )
        ),

        typography: {
            fontFamily: body.typography.fontFamily
        },

        footer:
            body.footer ??
            existing?.footer ??
            defaultSiteSettings.footer,

        headerStyle:
            body.headerStyle ??
            existing?.headerStyle ??
            defaultSiteSettings.headerStyle,

        footerStyle:
            body.footerStyle ??
            existing?.footerStyle ??
            defaultSiteSettings.footerStyle
    })

    const validationError = validateSiteSettings(settings)

    if (validationError) {
        throw createError({
            statusCode: 400,
            statusMessage: validationError
        })
    }

    settings.siteName = settings.siteName.trim()

    await collection.updateOne(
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
