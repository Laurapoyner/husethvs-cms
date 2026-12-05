
import { ObjectId } from 'mongodb'
import { getDatabase } from '../../../utils/mongodb.js'
import { requireAdmin } from '../../../utils/requireAdmin.js'

const fields = {
    alt: 200,
    title: 120,
    description: 300
}

export default defineEventHandler(async event => {
    // Kun administrator må ændre billedoplysninger.
    await requireAdmin(event)

    const id = getRouterParam(event, 'id')

    if (!id || !/^[a-f0-9]{24}$/i.test(id)) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Ugyldigt billed-ID'
        })
    }

    const body = await readBody(event)

    // Tillad kun de tre felter og kontrollér tekstlængderne.
    if (
        !body ||
        typeof body !== 'object' ||
        Array.isArray(body) ||
        Object.keys(body).some(
            key => !Object.hasOwn(fields, key)
        ) ||
        Object.entries(fields).some(
            ([key, max]) =>
                typeof body[key] !== 'string' ||
                body[key].length > max
        )
    ) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Ugyldige billedoplysninger'
        })
    }

    const seo = Object.fromEntries(
        Object.keys(fields).map(
            key => [key, body[key].trim()]
        )
    )

    const db = await getDatabase()

    // Opdaterer kun metadata i den eksisterende collection.
    const result = await db.collection('images').updateOne(
        { _id: new ObjectId(id) },
        {
            $set: {
                seo,
                updatedAt: new Date()
            }
        }
    )

    if (!result.matchedCount) {
        throw createError({
            statusCode: 404,
            statusMessage: 'Billedet findes ikke'
        })
    }

    return {
        success: true,
        seo
    }
})
