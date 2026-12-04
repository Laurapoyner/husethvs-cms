
import { ObjectId } from 'mongodb'
import { getDatabase } from '../../../../utils/mongodb.js'
import { requireAdmin } from '../../../../utils/requireAdmin.js'

// Tilladte publiceringsstatusser.
const allowedStatuses = ['draft', 'published']

const allowedSectionTypes = [
    'hero',
    'imageText',
    'text',
    'openingHours',
    'contact',
    'gallery'
]

function badRequest(message) {
    throw createError({
        statusCode: 400,
        statusMessage: message
    })
}

// Kontrollér siden inden publicering.
function validatePageForPublishing(page) {
    if (
        typeof page.title !== 'string' ||
        !page.title.trim() ||
        page.title.length > 200
    ) {
        badRequest('Siden skal have en gyldig titel.')
    }

    if (
        typeof page.slug !== 'string' ||
        !/^[a-z0-9-]{1,200}$/.test(page.slug)
    ) {
        badRequest('Siden skal have en gyldig URL.')
    }

    if (
        !Array.isArray(page.sections) ||
        page.sections.length === 0 ||
        page.sections.length > 50
    ) {
        badRequest(
            'Siden skal have mindst ét gyldigt modul før publicering.'
        )
    }

    const ids = new Set()

    for (const section of page.sections) {
        if (
            !section ||
            typeof section !== 'object' ||
            Array.isArray(section) ||
            typeof section.id !== 'string' ||
            !section.id ||
            !allowedSectionTypes.includes(section.type) ||
            typeof section.title !== 'string' ||
            typeof section.text !== 'string'
        ) {
            badRequest('Siden indeholder et ugyldigt modul.')
        }

        if (ids.has(section.id)) {
            badRequest('Siden indeholder dublerede modul-ID’er.')
        }

        ids.add(section.id)
    }
}

export default defineEventHandler(async event => {
    // Kun administratorer må ændre publiceringsstatus.
    await requireAdmin(event)

    const id = getRouterParam(event, 'id')

    if (!id || !/^[a-f0-9]{24}$/i.test(id)) {
        badRequest('Ugyldigt side-ID.')
    }

    const body = await readBody(event)

    if (
        !body ||
        typeof body !== 'object' ||
        Array.isArray(body) ||
        !allowedStatuses.includes(body.status)
    ) {
        badRequest('Ugyldig publiceringsstatus.')
    }

    const db = await getDatabase()
    const pages = db.collection('pages')
    const pageId = new ObjectId(id)

    // Hent den eksisterende side.
    const page = await pages.findOne({
        _id: pageId
    })

    if (!page) {
        throw createError({
            statusCode: 404,
            statusMessage: 'Siden blev ikke fundet.'
        })
    }

    // Kontroller kun indhold ved publicering.
    if (body.status === 'published') {
        validatePageForPublishing(page)

        // En offentlig URL skal være unik.
        const duplicate = await pages.findOne({
            _id: { $ne: pageId },
            slug: page.slug
        })

        if (duplicate) {
            throw createError({
                statusCode: 409,
                statusMessage:
                    'URL’en bruges allerede af en anden side.'
            })
        }
    }

    // Vi opdaterer kun publiceringsrelaterede felter.
    const update = {
        status: body.status,
        updatedAt: new Date()
    }

    // Gem første publiceringstidspunkt.
    if (
        body.status === 'published' &&
        !page.publishedAt
    ) {
        update.publishedAt = new Date()
    }

    const result = await pages.updateOne(
        { _id: pageId },
        {
            $set: update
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
        status: body.status
    }
})
