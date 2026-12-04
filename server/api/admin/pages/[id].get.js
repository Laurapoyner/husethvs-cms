
import { ObjectId } from 'mongodb'
import { getDatabase } from '../../../utils/mongodb.js'
import { requireAdmin } from '../../../utils/requireAdmin.js'

export default defineEventHandler(async (event) => {
    // Kun administratoren må hente siden
    await requireAdmin(event)

    // Henter sidens ID fra URL'en
    const id = getRouterParam(event, 'id')

    // Kontrollerer at ID'et har et gyldigt format
    if (!id || !ObjectId.isValid(id)) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Ugyldigt side-ID'
        })
    }

    const db = await getDatabase()

    // Finder siden ud fra dens MongoDB-ID
    const page = await db.collection('pages').findOne({
        _id: new ObjectId(id)
    })

    if (!page) {
        throw createError({
            statusCode: 404,
            statusMessage: 'Siden blev ikke fundet'
        })
    }

    return page
})
