
import { getDatabase } from '../../utils/mongodb.js'
import { requireAdmin } from '../../utils/requireAdmin.js'

// Hvor mange billeder der må vises på én side
const defaultPageSize = 24
const maxPageSize = 48

// Sørger for, at sidetal og antal er gyldige
function positiveInteger(value, fallback, maximum) {
    const number = Number(value)

    if (!Number.isInteger(number) || number < 1) {
        return fallback
    }

    return Math.min(number, maximum)
}

// Beskytter søgningen mod særlige regex-tegn
function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// Fælles billedoplysninger uden binære billeddata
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

export default defineEventHandler(async (event) => {
    // Kun administratorer må hente mediebiblioteket
    await requireAdmin(event)

    const db = await getDatabase()
    const collection = db.collection('images')
    const query = getQuery(event)

    /*
     * GAMMEL VISNING
     *
     * Eksisterende billedvælgere bruger:
     * GET /api/admin/images
     *
     * De skal fortsat modtage et array.
     */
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

    /*
     * NY VISNING
     *
     * Dashboard og modalvindue kan bruge:
     * GET /api/admin/images?view=library
     *
     * Her får vi søgning, sidetal og SEO.
     */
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

    const search = (
        typeof query.q === 'string'
            ? query.q
            : ''
    ).trim().slice(0, 100)

    // Søg i både filnavn og billedtitel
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

    const total = await collection.countDocuments(filter)

    // Henter kun metadata - aldrig de binære billeddata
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

    return {
        images: images.map(image => {
            const seo = {
                alt: image.seo?.alt ?? '',
                title: image.seo?.title ?? '',
                description: image.seo?.description ?? ''
            }

            return {
                ...formatImage(image),

                // Billedets standard-SEO-oplysninger
                seo,

                // Foreløbig advarsel:
                // Standard-ALT er ikke udfyldt
                missingDefaultAlt: !seo.alt.trim()
            }
        }),

        // Bruges til sideinddeling i mediebiblioteket
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
    }
})
