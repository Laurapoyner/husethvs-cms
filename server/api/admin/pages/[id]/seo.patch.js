
import { ObjectId } from 'mongodb'
import { getDatabase } from '../../../../utils/mongodb.js'
import { requireAdmin } from '../../../../utils/requireAdmin.js'

const headingTypes = ['hero', 'imageText', 'text']
const imageTypes = ['hero', 'imageText']
const headingLevels = ['h1', 'h2', 'h3']

function badRequest(message) {
    throw createError({
        statusCode: 400,
        statusMessage: message
    })
}

// Kontrollér tekstfelter fra SEO-formularen.
function validateText(value, maxLength, field) {
    if (
        typeof value !== 'string' ||
        value.length > maxLength
    ) {
        badRequest(`${field} er ugyldigt eller for langt.`)
    }

    return value.trim()
}

// Valider SEO-oplysninger for de enkelte moduler.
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

    // Gem kun felter, vi udtrykkeligt understøtter.
    const cleaned = Object.create(null)

    for (const [sectionId, value] of Object.entries(settings)) {
        const section = sectionMap.get(sectionId)

        if (
            !section ||
            !value ||
            typeof value !== 'object' ||
            Array.isArray(value)
        ) {
            badRequest(
                'SEO-oplysningerne henviser til et modul, der ikke findes.'
            )
        }

        const result = {}

        // H1, H2 eller H3 på tekstbaserede moduler.
        if (headingTypes.includes(section.type)) {
            const headingLevel =
                value.headingLevel ??
                section.headingLevel ??
                (section.type === 'hero' ? 'h1' : 'h2')

            if (!headingLevels.includes(headingLevel)) {
                badRequest('Ugyldigt overskriftsniveau.')
            }

            result.headingLevel = headingLevel
        }

        // Alt-tekst på Hero og Billede/tekst.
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
                badRequest(
                    'Ugyldig indstilling for dekorativt billede.'
                )
            }

            result.decorative = value.decorative === true
        }

        // Alt-tekster på de enkelte galleribilleder.
        if (section.type === 'gallery') {
            const images = value.images ?? {}

            if (
                !images ||
                typeof images !== 'object' ||
                Array.isArray(images)
            ) {
                badRequest('Ugyldige SEO-oplysninger for galleri.')
            }

            const existingImages = new Map(
                (section.images || []).map(image => [
                    image.id,
                    image
                ])
            )

            const cleanedImages = Object.create(null)

            for (
                const [imageId, imageSettings]
                of Object.entries(images)
            ) {
                const image = existingImages.get(imageId)

                if (
                    !image ||
                    !imageSettings ||
                    typeof imageSettings !== 'object' ||
                    Array.isArray(imageSettings)
                ) {
                    badRequest(
                        'SEO-oplysningerne henviser til et billede, der ikke findes.'
                    )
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
                    badRequest(
                        'Ugyldig indstilling for dekorativt galleribillede.'
                    )
                }

                cleanedImages[imageId] = {
                    alt,
                    decorative:
                        imageSettings.decorative === true
                }
            }

            result.images = cleanedImages
        }

        cleaned[sectionId] = result
    }

    return cleaned
}

export default defineEventHandler(async event => {
    // Kun administratorer må redigere SEO.
    await requireAdmin(event)

    const id = getRouterParam(event, 'id')

    if (!id || !/^[a-f0-9]{24}$/i.test(id)) {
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

    // Sidebaserede SEO-oplysninger.
    const seo = {
        title: validateText(
            body.title,
            100,
            'SEO-titel'
        ),
        description: validateText(
            body.description,
            300,
            'Meta description'
        ),
        ogTitle: validateText(
            body.ogTitle,
            100,
            'Delingstitel'
        ),
        ogDescription: validateText(
            body.ogDescription,
            300,
            'Delingsbeskrivelse'
        ),
        ogImage: validateText(
            body.ogImage,
            2000,
            'Delingsbillede'
        ),
        noIndex: body.noIndex
    }

    // Delingsbilledet skal komme fra mediebiblioteket.
    if (
        seo.ogImage &&
        !/^\/api\/images\/[a-f0-9]{24}$/i.test(
            seo.ogImage
        )
    ) {
        badRequest('Vælg et gyldigt delingsbillede.')
    }

    if (typeof seo.noIndex !== 'boolean') {
        badRequest('Ugyldig indekseringsindstilling.')
    }

    const db = await getDatabase()
    const pages = db.collection('pages')
    const pageId = new ObjectId(id)

    // Moduler skal findes, før deres SEO kan gemmes.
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

    // SEO gemmes separat fra sidens indhold.
    const result = await pages.updateOne(
        { _id: pageId },
        {
            $set: {
                seo,
                sectionSeo,
                updatedAt: new Date()
            }
        }
    )

    if (result.matchedCount === 0) {
        throw createError({
            statusCode: 404,
            statusMessage: 'Siden blev ikke fundet.'
        })
    }

    return {
        success: true,
        seo,
        sectionSeo
    }
})
