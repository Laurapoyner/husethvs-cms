
import { ObjectId } from 'mongodb'
import { getDatabase } from '../../../utils/mongodb.js'
import { requireAdmin } from '../../../utils/requireAdmin.js'

export default defineEventHandler(async (event) => {
    // Kontrollerer administratorens adgang
    await requireAdmin(event)

    // Henter sidens ID fra URL'en
    const id = getRouterParam(event, 'id')

    if (!id || !ObjectId.isValid(id)) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Ugyldigt side-ID'
        })
    }

    // Henter de nye værdier fra formularen
    const body = await readBody(event)

    const title = body?.title?.trim()
    const slug = body?.slug?.trim()


    // Henter sidens indholdsmoduler
    const sections = body?.sections

    // Kontrollerer at modulerne er en liste
    if (
        !Array.isArray(sections) ||
        sections.length > 50
    ) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Ugyldige indholdsmoduler'
        })
    }

    // Kontrollerer hvert modul
    const validSections = sections.every(section =>
        section &&
        typeof section.id === 'string' &&
        section.id.length > 0 &&
        ['hero', 'imageText', 'text'].includes(section.type) &&
        typeof section.title === 'string' &&
        typeof section.text === 'string' &&
        typeof section.image === 'string' &&
        ['left', 'right'].includes(section.imagePosition) &&
        section.title.length <= 200 &&
        section.text.length <= 10000
    )

    if (!validSections ||
        new Set(sections.map(section => section.id)).size !== sections.length) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Et eller flere moduler er ugyldige'
        })
    }


    const showInNavigation = body?.showInNavigation

    // Kontrollerer at værdien er true eller false
    if (typeof showInNavigation !== 'boolean') {
        throw createError({
            statusCode: 400,
            statusMessage: 'Ugyldig navigationsindstilling'
        })
    }

    // Validerer titel og URL
    if (
        typeof title !== 'string' ||
        !title ||
        typeof slug !== 'string' ||
        !/^[a-z0-9-]+$/.test(slug)
    ) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Ugyldig titel eller URL'
        })
    }

    const db = await getDatabase()
    const pages = db.collection('pages')

    // Kontrollerer, at URL'en ikke bruges af en anden side
    const existing = await pages.findOne({
        slug,
        _id: { $ne: new ObjectId(id) }
    })

    if (existing) {
        throw createError({
            statusCode: 409,
            statusMessage: 'URL findes allerede'
        })
    }

    // Opdaterer siden i databasen
    const result = await pages.updateOne(
        { _id: new ObjectId(id) },
        {

            $set: {
                title,
                slug,
                showInNavigation,

                // Gemmer kun de felter, vores moduler bruger
                sections: sections.map(section => ({
                    id: section.id,
                    type: section.type,
                    title: section.title,
                    text: section.text,
                    image: section.image,
                    imagePosition: section.imagePosition
                })),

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

    return { success: true }
})
