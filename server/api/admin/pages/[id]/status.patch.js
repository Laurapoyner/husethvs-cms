
import { ObjectId } from 'mongodb'
import { getDatabase } from '../../../../utils/mongodb.js'
import { requireAdmin } from '../../../../utils/requireAdmin.js'

const headingTypes = ['hero', 'imageText', 'text']
const imageTypes = ['hero', 'imageText']

function badRequest(message) {
    throw createError({
        statusCode: 400,
        statusMessage: message
    })
}

function validateText(value, maxLength, field) {
    if (
        typeof value !== 'string' ||
        value.length > maxLength
    ) {
        badRequest(`${field} er ugyldigt eller for langt.`)
    }

    return value.trim()
}

function validateSectionSeo(settings, sections) {
    if (
        !settings ||
        typeof settings !== 'object' ||
        Array.isArray(settings)
    ) {
        badRequest('Ugyldige SEO-indstillinger for moduler.')
    }

    const sectionMap = new Map(
        sections.map(section => [section.id, section])
    )

    const cleaned = {}

    for (const [sectionId, value] of Object.entries(settings)) {
        const section = sectionMap.get(sectionId)

        if (
            !section ||
            !value ||
            typeof value !== 'object' ||
            Array.isArray(value)
        ) {
            badRequest('Et SEO-modul findes ikke længere.')
        }

        const result = {}

        if (headingTypes.includes(section.type)) {
            const headingLevel = value.headingLevel ??
                section.headingLevel ??
                (section.type === 'hero' ? 'h1' : 'h2')

            if (!['h1', 'h2', 'h3'].includes(headingLevel)) {
                badRequest('Ugyldigt overskriftsniveau.')
            }

            result.headingLevel = headingLevel
        }

        if (imageTypes.includes(section.type)) {
            result.imageAlt = validateText(
                value.imageAlt ?? section.imageAlt ?? '',
                200,
                'Billedets alt-tekst'
            )

            if (
                value.decorative !== undefined &&
                typeof value.decorative !== 'boolean'
            ) {
                badRequest('Ugyldig indstilling for dekorativt billede.')
            }

            result.decorative = value.decorative === true
        }

        if (section.type === 'gallery') {
            const images = value.images ?? {}

            if (
                !images ||
                typeof images !== 'object' ||
                Array.isArray(images)
            ) {
                badRequest('Ugyldige gallerioplysninger.')
            }

            const existing = new Map(
                (section.images || []).map(image => [
                    image.id,
                    image
                ])
            )

            result.images = {}

            for (const [imageId, imageSettings] of Object.entries(images)) {
                const image = existing.get(imageId)

                if (
                    !image ||
                    !imageSettings ||
                    typeof imageSettings !== 'object' ||
                    Array.isArray(imageSettings)
                ) {
                    badRequest('Et galleribillede findes ikke længere.')
                }

                const alt = validateText(
                    imageSettings.alt ?? image.alt ?? '',
                    200,
                    'Galleriets alt-tekst'
                )

                if (
                    imageSettings.decorative !== undefined &&
                    typeof imageSettings.decorative !== 'boolean'
                ) {
                    badRequest('Ugyldig billedindstilling.')
                }

                result.images[imageId] = {
                    alt,
                    decorative:
                        imageSettings.decorative === true
                }
            }
        }

        cleaned[sectionId] = result
    }

    return cleaned
}

export default defineEventHandler(async event => {
    await requireAdmin(event)

    const id = getRouterParam(event, 'id')

    if (!id || !ObjectId.isValid(id)) {
        badRequest('Ugyldigt side-ID.')
    }

    const body = await readBody(event)

    if (
        !body ||
        typeof body !== 'object' ||
        Array.isArray(body)
    ) {
        badRequest('Ugyldige SEO-oplysninger.')
    }

    const seo = {
        title: validateText(
            body.title, 100, 'SEO-titel'
        ),
        description: validateText(
            body.description, 300, 'Meta description'
        ),
        ogTitle: validateText(
            body.ogTitle, 100, 'Delingstitel'
        ),
        ogDescription: validateText(
            body.ogDescription, 300, 'Delingsbeskrivelse'
        ),
        ogImage: validateText(
            body.ogImage, 2000, 'Delingsbillede'
        ),
        noIndex: body.noIndex
    }

    if (
        typeof seo.noIndex !== 'boolean' ||
        (
            seo.ogImage &&
            !/^\/api\/images\/[a-f0-9]{24}$/i.test(seo.ogImage)
        )
    ) {
        badRequest('Ugyldigt delingsbillede eller noindex.')
    }

    const db = await getDatabase()
    const pages = db.collection('pages')
    const pageId = new ObjectId(id)

    const page = await pages.findOne({
        _id: pageId
    })

    if (!page) {
        throw createError({
            statusCode: 404,
            statusMessage: 'Siden blev ikke fundet.'
        })
    }

    const sectionSeo = validateSectionSeo(
        body.sectionSeo ?? {},
        page.sections || []
    )

    await pages.updateOne(
        { _id: pageId },
        {
            $set: {
                seo,
                sectionSeo,
                updatedAt: new Date()
            }
        }
    )

    return {
        success: true,
        seo,
        sectionSeo
    }
})
