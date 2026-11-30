
import { ObjectId } from 'mongodb'
import { getDatabase } from '../../../../utils/mongodb.js'
import { requireAdmin } from '../../../../utils/requireAdmin.js'

export default defineEventHandler(async (event) => {
    await requireAdmin(event)

    const id = getRouterParam(event, 'id')

    if (!id || !ObjectId.isValid(id)) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Ugyldigt side-ID'
        })
    }

    const body = await readBody(event)

    if (
        !body ||
        typeof body !== 'object' ||
        Array.isArray(body)
    ) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Ugyldige SEO-oplysninger'
        })
    }

    const fields = {
        title: 100,
        description: 300,
        ogTitle: 100,
        ogDescription: 300
    }

    const seo = {}

    // Valider alle tekstfelter.
    for (const [field, maxLength] of Object.entries(fields)) {
        if (
            typeof body[field] !== 'string' ||
            body[field].length > maxLength
        ) {
            throw createError({
                statusCode: 400,
                statusMessage:
                    `Feltet ${field} er ugyldigt eller for langt`
            })
        }

        seo[field] = body[field].trim()
    }

    // Kun billeder fra vores eget mediebibliotek.
    if (
        typeof body.ogImage !== 'string' ||
        (
            body.ogImage !== '' &&
            !/^\/api\/images\/[a-f0-9]{24}$/i.test(
                body.ogImage
            )
        )
    ) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Vælg et gyldigt delingsbillede'
        })
    }

    if (typeof body.noIndex !== 'boolean') {
        throw createError({
            statusCode: 400,
            statusMessage: 'Ugyldig indekseringsindstilling'
        })
    }

    seo.ogImage = body.ogImage
    seo.noIndex = body.noIndex

    const db = await getDatabase()

    const result = await db.collection('pages').updateOne(
        { _id: new ObjectId(id) },
        {
            $set: {
                seo,
                updatedAt: new Date()
            }
        }
    )

    if (result.matchedCount === 0) {
        throw createError({
            statusCode: 404,
            statusMessage: 'Siden findes ikke'
        })
    }

    return {
        success: true,
        seo
    }
})
