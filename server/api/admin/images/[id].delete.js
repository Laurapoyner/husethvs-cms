
import { ObjectId } from 'mongodb'
import { getDatabase } from '../../../utils/mongodb.js'
import { requireAdmin } from '../../../utils/requireAdmin.js'
import { getMediaUsage } from '../../../utils/mediaUsage.js'

export default defineEventHandler(async event => {
    // Kun en logget ind administrator.
    await requireAdmin(event)

    const id = getRouterParam(event, 'id')

    if (!/^[a-f0-9]{24}$/i.test(id ?? '')) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Ugyldigt billed-ID'
        })
    }

    const db = await getDatabase()
    const images = db.collection('images')
    const imageId = new ObjectId(id)

    const image = await images.findOne(
        { _id: imageId },
        { projection: { _id: 1 } }
    )

    if (!image) {
        throw createError({
            statusCode: 404,
            statusMessage: 'Billedet findes ikke'
        })
    }

    // Undersøg faktisk brug i databasen.
    // Kan ikke omgås ved et direkte DELETE-request.
    const url = `/api/images/${id.toLowerCase()}`

    const usage = await getMediaUsage(db, [url])
    const refs = usage.get(url) ?? []

    const publicRefs = refs.filter(
        ref => ref.status === 'published'
    )

    if (publicRefs.length > 0) {
        throw createError({
            statusCode: 409,
            statusMessage:
                'Billedet bruges offentligt. Udskift det først.',
            data: {
                usage: publicRefs
            }
        })
    }

    // Billeder anvendt alene i kladder
    // kan slettes efter advarsel i brugerfladen.
    const result = await images.deleteOne({
        _id: imageId
    })

    if (!result.deletedCount) {
        throw createError({
            statusCode: 404,
            statusMessage: 'Billedet findes ikke'
        })
    }

    return {
        success: true
    }
})
