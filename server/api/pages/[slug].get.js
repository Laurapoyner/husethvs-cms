
import { getDatabase } from '../../utils/mongodb.js'

export default defineEventHandler(async event => {
    const slug = getRouterParam(event, 'slug')

    if (
        !slug ||
        !/^[a-z0-9-]{1,200}$/.test(slug)
    ) {
        throw createError({
            statusCode: 404,
            statusMessage: 'Siden findes ikke'
        })
    }

    const db = await getDatabase()

    // Kladder udleveres aldrig.
    const page = await db.collection('pages').findOne(
        {
            slug,
            status: 'published'
        },
        {
            projection: {
                _id: 0,
                title: 1,
                slug: 1,
                sections: 1,
                sectionSeo: 1,
                seo: 1
            }
        }
    )

    if (!page) {
        throw createError({
            statusCode: 404,
            statusMessage: 'Siden findes ikke'
        })
    }

    // Kombiner indholdsmoduler med separat gemt SEO.
    const sections = (page.sections || []).map(section => {
        const settings = page.sectionSeo?.[section.id] || {}
        const result = { ...section }

        if (
            ['hero', 'imageText', 'text']
                .includes(section.type)
        ) {
            result.headingLevel =
                settings.headingLevel ||
                section.headingLevel ||
                (section.type === 'hero' ? 'h1' : 'h2')
        }

        if (
            ['hero', 'imageText']
                .includes(section.type)
        ) {
            result.imageAlt = settings.decorative
                ? ''
                : settings.imageAlt ??
                section.imageAlt ?? ''
        }

        if (section.type === 'gallery') {
            result.images = (section.images || []).map(image => {
                const imageSettings =
                    settings.images?.[image.id] || {}

                return {
                    ...image,
                    alt: imageSettings.decorative
                        ? ''
                        : imageSettings.alt ??
                        image.alt ?? ''
                }
            })
        }

        return result
    })

    return {
        title: page.title,
        slug: page.slug,
        seo: page.seo,
        sections
    }
})
