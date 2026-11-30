
import { getDatabase } from '../utils/mongodb.js'

export default defineEventHandler(async (event) => {
    const config = useRuntimeConfig(event)

    const siteUrl = (
        config.public.siteUrl ||
        getRequestURL(event).origin
    ).replace(/\/+$/, '')

    const db = await getDatabase()

    // Kun publicerede sider, som må indekseres.
    const pages = await db.collection('pages')
        .find({
            status: 'published',
            'seo.noIndex': { $ne: true }
        })
        .project({
            _id: 0,
            slug: 1,
            updatedAt: 1
        })
        .toArray()

    const items = pages
        .filter(page =>
            typeof page.slug === 'string' &&
            /^[a-z0-9-]{1,200}$/.test(page.slug)
        )
        .map(page => {
            const path = page.slug === 'forside'
                ? '/'
                : `/${page.slug}`

            const location = `${siteUrl}${path}`

            const timestamp = page.updatedAt
                ? new Date(page.updatedAt)
                : null

            const lastModified =
                timestamp &&
                    !Number.isNaN(timestamp.getTime())
                    ? `<lastmod>${timestamp.toISOString()}</lastmod>`
                    : ''

            return `
    <url>
        <loc>${location.replaceAll('&', '&amp;')}</loc>
        ${lastModified}
    </url>`
        })
        .join('')

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${items}
</urlset>`

    setHeader(
        event,
        'Content-Type',
        'application/xml; charset=utf-8'
    )

    return xml
})
