
import { getDatabase } from '../../utils/mongodb.js'
import { requireAdmin } from '../../utils/requireAdmin.js'

const defaultPageSize = 24
const maxPageSize = 48

function positiveInteger(value, fallback, maximum) {
    const number = Number(value)
    return Number.isInteger(number) && number > 0
        ? Math.min(number, maximum)
        : fallback
}

// Undgår, at specialtegn ændrer betydningen af en søgning.
function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function formatImage(image) {
    return {
        id: image._id.toString(),
        filename: image.filename,
        contentType: image.contentType,
        size: image.size,
        createdAt: image.createdAt,
        url: `/api/images/${image._id}`
    }
}

// Finder billedernes anvendelse og lokale ALT-tekster på siderne.
function findImageUsage(pages, imageUrls) {
    const usage = new Map(
        imageUrls.map(url => [url, []])
    )

    for (const page of pages) {
        for (const section of page.sections ?? []) {
            const sectionSeo =
                page.sectionSeo?.[section.id] ?? {}

            function record(url, alt, decorative, type) {
                if (!usage.has(url)) return

                usage.get(url).push({
                    pageId: String(page._id),
                    pageTitle:
                        page.title ||
                        page.slug ||
                        'Unavngiven side',
                    type,
                    missingAlt:
                        decorative !== true &&
                        !String(alt ?? '').trim()
                })
            }

            // Hero og billede/tekst har ét billede.
            if (
                section.type === 'hero' ||
                section.type === 'imageText'
            ) {
                record(
                    section.image,
                    sectionSeo.imageAlt ?? section.imageAlt,
                    sectionSeo.decorative,
                    section.type === 'hero'
                        ? 'Hero'
                        : 'Billede og tekst'
                )
            }

            // Gallerier har en ALT-tekst pr. billede.
            if (section.type === 'gallery') {
                for (const image of section.images ?? []) {
                    const imageSeo =
                        sectionSeo.images?.[image.id] ?? {}

                    record(
                        image.url,
                        imageSeo.alt ?? image.alt,
                        imageSeo.decorative,
                        'Galleri'
                    )
                }
            }
        }
    }

    return usage
}

export default defineEventHandler(async event => {
    await requireAdmin(event)

    const db = await getDatabase()
    const collection = db.collection('images')
    const query = getQuery(event)

    // Bevar gammelt array-format til eksisterende billedvælgere.
    if (query.view !== 'library') {
        const images = await collection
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

        return images.map(formatImage)
    }

    // Udvidet visning til dashboard og modal.
    const page = positiveInteger(
        query.page, 1, 10000
    )
    const limit = positiveInteger(
        query.limit, defaultPageSize, maxPageSize
    )
    const search = typeof query.q === 'string'
        ? query.q.trim().slice(0, 100)
        : ''

    const filter = search ? {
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
    } : {}

    const total = await collection.countDocuments(filter)

    // Hent kun metadata, ikke de store binære filer.
    const images = await collection
        .find(filter)
        .project({
            filename: 1,
            contentType: 1,
            size: 1,
            createdAt: 1,
            seo: 1
        })
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .toArray()

    // Kun dashboardet får brug for en scanning af siderne.
    // Modalvinduet skal fortsat hente billeder hurtigt.
    let usage = new Map()

    if (query.usage === '1' && images.length > 0) {
        const pages = await db.collection('pages')
            .find({})
            .project({
                title: 1,
                slug: 1,
                sections: 1,
                sectionSeo: 1
            })
            .toArray()

        usage = findImageUsage(
            pages,
            images.map(
                image => `/api/images/${image._id}`
            )
        )
    }

    return {
        images: images.map(image => {
            const seo = {
                alt: image.seo?.alt ?? '',
                title: image.seo?.title ?? '',
                description: image.seo?.description ?? ''
            }

            const url = `/api/images/${image._id}`

            return {
                ...formatImage(image),
                seo,
                missingDefaultAlt: !seo.alt.trim(),
                usage: usage.get(url) ?? []
            }
        }),
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
    }
})
