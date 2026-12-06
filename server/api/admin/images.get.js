
import { getDatabase } from '../../utils/mongodb.js'
import { requireAdmin } from '../../utils/requireAdmin.js'
import { getMediaUsage } from '../../utils/mediaUsage.js'

const defaultPageSize = 24
const maxPageSize = 48

function positiveInteger(value, fallback, maximum) {
    const number = Number(value)

    return Number.isInteger(number) && number > 0
        ? Math.min(number, maximum)
        : fallback
}

function escapeRegex(value) {
    return value.replace(
        /[.*+?^${}()|[\]\\]/g,
        '\\$&'
    )
}

function formatImage(image) {
    const seo = {
        alt: image.seo?.alt ?? '',
        title: image.seo?.title ?? '',
        description: image.seo?.description ?? ''
    }

    return {
        id: image._id.toString(),
        filename: image.filename,
        contentType: image.contentType,
        size: image.size,
        createdAt: image.createdAt,
        url: `/api/images/${image._id}`,
        seo,
        missingDefaultAlt: !seo.alt.trim()
    }
}

export default defineEventHandler(async event => {
    await requireAdmin(event)

    setResponseHeader(
        event,
        'Cache-Control',
        'no-store'
    )

    const db = await getDatabase()
    const collection = db.collection('images')
    const query = getQuery(event)

    // Bevar array-formatet til ældre billedvælgere.
    if (query.view !== 'library') {
        const images = await collection
            .find({})
            .project({
                filename: 1,
                contentType: 1,
                size: 1,
                createdAt: 1,
                seo: 1
            })
            .sort({ createdAt: -1 })
            .limit(100)
            .toArray()

        return images.map(formatImage)
    }

    const page = positiveInteger(
        query.page,
        1,
        10000
    )

    const limit = positiveInteger(
        query.limit,
        defaultPageSize,
        maxPageSize
    )

    const search = typeof query.q === 'string'
        ? query.q.trim().slice(0, 100)
        : ''

    const filter = search
        ? {
            $or: [
                {
                    filename: {
                        $regex: escapeRegex(search),
                        $options: 'i'
                    }
                },
                {
                    'seo.title': {
                        $regex: escapeRegex(search),
                        $options: 'i'
                    }
                }
            ]
        }
        : {}

    const [total, documents] = await Promise.all([
        collection.countDocuments(filter),

        collection.find(filter)
            .project({
                filename: 1,
                contentType: 1,
                size: 1,
                createdAt: 1,
                seo: 1
            })
            .sort({
                createdAt: -1,
                _id: -1
            })
            .skip((page - 1) * limit)
            .limit(limit)
            .toArray()
    ])

    // Samme billedbrugskontrol som DELETE-API'et.
    const usage = query.usage === '1'
        ? await getMediaUsage(
            db,
            documents.map(
                image => `/api/images/${image._id}`
            )
        )
        : null

    return {
        images: documents.map(image => {
            const item = formatImage(image)

            if (!usage) return item

            const refs = usage.get(item.url) ?? []

            return {
                ...item,
                usage: refs,

                canDelete: !refs.some(
                    ref => ref.status === 'published'
                )
            }
        }),

        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
    }
})
