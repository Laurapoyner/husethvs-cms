
import { ObjectId } from 'mongodb'
import { getDatabase } from '../../../utils/mongodb.js'
import { requireAdmin } from '../../../utils/requireAdmin.js'

export default defineEventHandler(async (event) => {
    // Kun administratorer må slette sider.
    await requireAdmin(event)

    const id = getRouterParam(event, 'id')

    // Kontrollér sidens MongoDB-ID.
    if (!id || !/^[a-f0-9]{24}$/i.test(id)) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Ugyldigt side-ID'
        })
    }

    const db = await getDatabase()
    const pages = db.collection('pages')

    const pageId = new ObjectId(id)

    // Find siden, før den slettes.
    const page = await pages.findOne({
        _id: pageId
    })

    if (!page) {
        throw createError({
            statusCode: 404,
            statusMessage: 'Siden blev ikke fundet'
        })
    }

    // Forsiden er beskyttet mod sletning.
    if (page.slug === 'forside') {
        throw createError({
            statusCode: 403,
            statusMessage: 'Forsiden kan ikke slettes'
        })
    }

    // Slet kun siden, hvis den stadig ikke er forsiden.
    const result = await pages.deleteOne({
        _id: pageId,
        slug: { $ne: 'forside' }
    })

    if (result.deletedCount !== 1) {
        throw createError({
            statusCode: 409,
            statusMessage: 'Siden kunne ikke slettes'
        })
    }

    // Billeder slettes ikke fra mediebiblioteket.
    return {
        success: true,
        message: 'Siden er slettet'
    }
})
