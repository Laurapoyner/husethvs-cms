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

function hasText(value) {
    return typeof value === 'string' && Boolean(value.trim())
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
        missingDefaultAlt: !hasText(seo.alt)
    }
}

// Samler billedoplysninger og registreret anvendelse.
function formatLibraryImage(image, usage) {
    const item = formatImage(image)
    const refs = usage.get(item.url) ?? []
    const inPublishedUse = refs.some(ref => ref.status === 'published')

    return {
        ...item,
        usage: refs,
        canDelete: !inPublishedUse,
        inUse: refs.length > 0,
        inPublishedUse,
        missingPageAlt: refs.some(ref => ref.missingAlt),
        missingPublishedAlt: refs.some(ref =>
            ref.status === 'published' && ref.missingAlt
        ),
        missingDraftAlt: refs.some(ref =>
            ref.status !== 'published' && ref.missingAlt
        ),
        missingTitle: !hasText(item.seo.title),
        missingDescription: !hasText(item.seo.description)
    }
}

function hasMissingFields(image) {
    return image.missingPageAlt ||
        image.missingDefaultAlt ||
        image.missingTitle ||
        image.missingDescription
}

// Statistik for hele mediebiblioteket.
function getLibraryStats(images) {
    function count(test) {
        return images.filter(test).length
    }

    function countField(field) {
        return {
            total: count(image => image[field]),
            used: count(image => image.inUse && image[field])
        }
    }

    return {
        total: images.length,
        used: count(image => image.inUse),
        published: count(image => image.inPublishedUse),
        missingUsed: count(image =>
            image.inUse && hasMissingFields(image)
        ),
        missingPublishedAlt: count(image =>
            image.missingPublishedAlt
        ),
        missingDraftAlt: count(image =>
            image.missingDraftAlt
        ),
        missingDefaultAlt: countField('missingDefaultAlt'),
        missingTitle: countField('missingTitle'),
        missingDescription: countField('missingDescription')
    }
}

function matchesUsage(image, filter) {
    switch (filter) {
        case 'used':
            return image.inUse

        case 'published':
            return image.inPublishedUse

        case 'draft-only':
            return image.inUse && !image.inPublishedUse

        case 'unused':
            return !image.inUse

        default:
            return true
    }
}

function matchesMissingFields(image, filter) {
    switch (filter) {
        case 'any':
            return hasMissingFields(image)

        case 'published-alt':
            return image.missingPublishedAlt

        case 'page-alt':
            return image.missingPageAlt

        case 'default-alt':
            return image.missingDefaultAlt

        case 'title':
            return image.missingTitle

        case 'description':
            return image.missingDescription

        default:
            return true
    }
}

// Manglende ALT på publicerede sider har højeste prioritet.
function missingPriority(image) {
    if (image.missingPublishedAlt) return 0
    if (image.inPublishedUse && hasMissingFields(image)) return 1
    if (image.inUse && hasMissingFields(image)) return 2
    if (hasMissingFields(image)) return 3

    return 4
}

function usagePriority(image) {
    if (image.inPublishedUse) return 0
    if (image.inUse) return 1

    return 2
}

function sortLibrary(images, order) {
    switch (order) {
        case 'oldest':
            return images.reverse()

        case 'filename':
            return images.sort((a, b) =>
                String(a.filename ?? '').localeCompare(
                    String(b.filename ?? ''), 'da'
                )
            )

        case 'used-first':
            return images.sort((a, b) =>
                usagePriority(a) - usagePriority(b)
            )

        case 'missing-first':
            return images.sort((a, b) =>
                missingPriority(a) - missingPriority(b)
            )

        default:
            return images
    }
}

async function getLibraryWithUsage(
    db,
    collection,
    query,
    search,
    page,
    limit
) {
    // Henter metadata uden de binære billeddata.
    const documents = await collection.find({})
        .project({
            filename: 1,
            contentType: 1,
            size: 1,
            createdAt: 1,
            seo: 1
        })
        .sort({ createdAt: -1, _id: -1 })
        .toArray()

    const usage = await getMediaUsage(
        db,
        documents.map(image => `/api/images/${image._id}`)
    )

    const library = documents.map(image =>
        formatLibraryImage(image, usage)
    )

    const stats = getLibraryStats(library)

    const pattern = search
        ? new RegExp(escapeRegex(search), 'i')
        : null

    const filtered = library.filter(image =>
        (!pattern ||
            pattern.test(image.filename ?? '') ||
            pattern.test(image.seo.title)) &&
        matchesUsage(image, query.usageFilter) &&
        matchesMissingFields(image, query.missingFilter)
    )

    sortLibrary(filtered, query.sort)

    const total = filtered.length
    const start = (page - 1) * limit

    return {
        images: filtered.slice(start, start + limit),
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        stats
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

    // Array-format til billedvælgere.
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

    // Statistik og filtrering af billedbrug.
    if (query.usage === '1') {
        return getLibraryWithUsage(
            db,
            collection,
            query,
            search,
            page,
            limit
        )
    }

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

    return {
        images: documents.map(formatImage),
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
    }
})