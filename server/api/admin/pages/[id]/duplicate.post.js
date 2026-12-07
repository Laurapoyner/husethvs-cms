
import { ObjectId } from 'mongodb'
import { getDatabase } from '../../../../utils/mongodb.js'
import { requireAdmin } from '../../../../utils/requireAdmin.js'

function httpError(statusCode, statusMessage) {
    throw createError({ statusCode, statusMessage })
}

// Kopien skal altid have en ny, ledig URL.
function duplicateSlug(sourceSlug, number) {
    const suffix = number === 1
        ? '-kopi'
        : `-kopi-${number}`

    const base = sourceSlug
        .slice(0, 200 - suffix.length)
        .replace(/-+$/, '')

    return `${base}${suffix}`
}

export default defineEventHandler(async event => {
    // Kun en administrator må duplikere sider.
    await requireAdmin(event)

    const id = getRouterParam(event, 'id')

    if (!id || !/^[a-f0-9]{24}$/i.test(id)) {
        httpError(400, 'Ugyldigt side-ID.')
    }

    const db = await getDatabase()
    const pages = db.collection('pages')

    // Find den side, der skal kopieres.
    const source = await pages.findOne({
        _id: new ObjectId(id)
    })

    if (!source) {
        httpError(404, 'Siden blev ikke fundet.')
    }

    const sourceSlug = /^[a-z0-9-]{1,200}$/.test(
        source.slug
    )
        ? source.slug
        : 'side'

    const suffix = ' (kopi)'

    const title = `${String(source.title || 'Side').slice(
        0,
        200 - suffix.length
    )
        }${suffix}`

    // Find en ledig URL: -kopi, -kopi-2, -kopi-3 osv.
    for (let number = 1; number <= 100; number++) {
        const slug = duplicateSlug(sourceSlug, number)

        const existing = await pages.findOne(
            { slug },
            { projection: { _id: 1 } }
        )

        if (existing) {
            continue
        }

        const now = new Date()

        // Kopier kun de relevante indholdsfelter.
        // Aldrig originalens ID eller publiceringsstatus.
        const copy = {
            title,
            slug,

            // Kopien må ikke blive offentlig automatisk.
            status: 'draft',
            showInNavigation: false,

            // Bevar moduler og deres rækkefølge.
            sections: source.sections ?? [],

            // Bevar SEO og modulernes ALT-tekster.
            seo: source.seo ?? {
                title: '',
                description: ''
            },
            sectionSeo: source.sectionSeo ?? {},

            // Kopien får sine egne datoer.
            createdAt: now,
            updatedAt: now
        }

        try {
            const result = await pages.insertOne(copy)

            return {
                success: true,
                id: result.insertedId.toString(),
                slug,
                status: 'draft'
            }
        } catch (error) {
            // Hvis to kopier oprettes samtidigt,
            // kan et unikt databaseindeks opdage
            // en dublet-URL. Prøv næste nummer.
            if (error?.code === 11000) {
                continue
            }

            throw error
        }
    }

    httpError(
        409,
        'Kunne ikke finde en ledig URL til kopien.'
    )
})
