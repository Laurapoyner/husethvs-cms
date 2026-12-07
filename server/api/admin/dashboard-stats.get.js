
import { getDatabase } from '../../utils/mongodb.js'
import { requireAdmin } from '../../utils/requireAdmin.js'

export default defineEventHandler(async (event) => {
    // Statistikken er kun tilgængelig for administratoren.
    await requireAdmin(event)

    const db = await getDatabase()
    const pages = db.collection('pages')
    const images = db.collection('images')

    // Hent kun SEO-metadata og optællinger.
    // Ingen billedfiler eller sideindhold hentes.
    const [
        publishedPages,
        drafts,
        imageTotal,
        altFilled,
        descriptionFilled
    ] = await Promise.all([
        pages.find(
            { status: 'published' },
            {
                projection: {
                    'seo.title': 1,
                    'seo.description': 1
                }
            }
        ).toArray(),

        pages.countDocuments({
            status: { $ne: 'published' }
        }),

        images.countDocuments({}),

        // Billeder med udfyldt standard-ALT.
        images.countDocuments({
            'seo.alt': {
                $type: 'string',
                $regex: /\S/
            }
        }),

        // Billeder med udfyldt beskrivelse.
        images.countDocuments({
            'seo.description': {
                $type: 'string',
                $regex: /\S/
            }
        })
    ])

    // To SEO-felter pr. publiceret side.
    // Vi tæller felter udfyldt i CMS'ets SEO-editor.
    let seoTitleFilled = 0
    let seoDescriptionFilled = 0

    for (const page of publishedPages) {
        if (
            typeof page.seo?.title === 'string' &&
            page.seo.title.trim()
        ) {
            seoTitleFilled++
        }

        if (
            typeof page.seo?.description === 'string' &&
            page.seo.description.trim()
        ) {
            seoDescriptionFilled++
        }
    }

    const seoTotal = publishedPages.length * 2
    const seoFilled =
        seoTitleFilled + seoDescriptionFilled

    return {
        pages: {
            published: publishedPages.length,
            drafts
        },

        seo: {
            filled: seoFilled,
            total: seoTotal,
            missing: seoTotal - seoFilled,
            titleFilled: seoTitleFilled,
            descriptionFilled: seoDescriptionFilled
        },

        images: {
            total: imageTotal,
            altFilled,
            descriptionFilled
        }
    }
})
