
import { ObjectId } from 'mongodb'
import { getDatabase } from '../../utils/mongodb.js'

export default defineEventHandler(async (event) => {
    // Henter billedets ID fra URL'en
    const id = getRouterParam(event, 'id')

    // Kontrollerer, at ID'et er gyldigt
    if (!id || !ObjectId.isValid(id)) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Ugyldigt billed-ID'
        })
    }

    // Henter billedet fra MongoDB
    const db = await getDatabase()

    const image = await db.collection('images').findOne({
        _id: new ObjectId(id)
    })

    if (!image) {
        throw createError({
            statusCode: 404,
            statusMessage: 'Billedet blev ikke fundet'
        })
    }

    // Tillader kun de billedformater, vi understøtter
    const allowedTypes = [
        'image/jpeg',
        'image/png',
        'image/webp'
    ]

    if (!allowedTypes.includes(image.contentType)) {
        throw createError({
            statusCode: 415,
            statusMessage: 'Billedformatet understøttes ikke'
        })
    }

    // Fortæller browseren, at svaret er et billede
    setHeader(event, 'Content-Type', image.contentType)
    setHeader(event, 'X-Content-Type-Options', 'nosniff')
    setHeader(event, 'Cache-Control', 'public, max-age=3600')

    // Sender selve billedfilen til browseren
    return image.data.buffer
})
