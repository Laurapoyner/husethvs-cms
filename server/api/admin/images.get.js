
import { getDatabase } from '../../utils/mongodb.js'
import { requireAdmin } from '../../utils/requireAdmin.js'

export default defineEventHandler(async (event) => {
    // Kun administratoren må se mediebiblioteket
    await requireAdmin(event)

    // Henter databasen
    const db = await getDatabase()

    // Henter billederne uden de store binære filer
    const images = await db.collection('images')
        .find({})
        .project({
            filename: 1,
            contentType: 1,
            size: 1,
            createdAt: 1
        })
        .sort({ createdAt: -1 })
        .limit(100)
        .toArray()

    // Tilføjer en URL, så billederne kan vises
    return images.map(image => ({
        id: image._id.toString(),
        filename: image.filename,
        contentType: image.contentType,
        size: image.size,
        createdAt: image.createdAt,
        url: `/api/images/${image._id}`
    }))
})
