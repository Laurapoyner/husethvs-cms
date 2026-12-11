import { ObjectId } from 'mongodb'
import { getDatabase } from '../../utils/mongodb.js'
import { requireAdmin } from '../../utils/requireAdmin.js'

export default defineEventHandler(async event => {
    await requireAdmin(event)

    const body = await readBody(event)
    const ids = body?.ids

    // Validerer sidernes ID'er.
    if (
        !Array.isArray(ids) ||
        !ids.every(id =>
            typeof id === 'string' &&
            /^[a-f0-9]{24}$/i.test(id)
        ) ||
        new Set(ids).size !== ids.length
    ) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Ugyldig rækkefølge'
        })
    }

    const db = await getDatabase()
    const pages = db.collection('pages')

    const navigationPages = await pages.find({
        status: 'published',
        showInNavigation: true,
        slug: { $nin: ['forside', '', null] }
    })
        .project({ _id: 1 })
        .toArray()

    const allowedIds = new Set(
        navigationPages.map(page => String(page._id))
    )

    // Kontrollerer, at alle menupunkter er med.
    if (
        ids.length !== allowedIds.size ||
        !ids.every(id => allowedIds.has(id))
    ) {
        throw createError({
            statusCode: 409,
            statusMessage:
                'Navigationen er ændret. Genindlæs siden.'
        })
    }

    // Gemmer menupunkternes rækkefølge.
    if (ids.length) {
        await pages.bulkWrite(
            ids.map((id, index) => ({
                updateOne: {
                    filter: {
                        _id: new ObjectId(id),
                        status: 'published',
                        showInNavigation: true
                    },
                    update: {
                        $set: {
                            navigationOrder: index
                        }
                    }
                }
            }))
        )
    }

    return {
        success: true
    }
})