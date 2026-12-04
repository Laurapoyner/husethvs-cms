
import { getDatabase } from '../utils/mongodb.js'

// XML kræver, at specialtegn i adresser bliver escaped.
function escapeXml(value) {
    return String(value)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&apos;')
}

// GET /sitemap.xml
export default defineEventHandler(async event => {
    const config = useRuntimeConfig(event)

    const siteUrl = (
        config.public.siteUrl || getRequestURL(event).origin
    ).replace(/\/+$/, '')

    const db = await getDatabase()

    // Kladder og sider med noIndex kommer ikke i sitemap.
    const pages = await db.collection('pages')
        .find({
            status: 'published',
            'seo.noIndex': { $ne: true }
        })
        .project({ _id: 0, slug: 1, updatedAt: 1 })
        .toArray()

    const seenPaths = new Set()
    const entries = []

    for (const page of pages) {
        if (
            typeof page.slug !== 'string' ||
            !/^[a-z0-9-]{1,200}$/.test(page.slug)
        ) continue

        // Forsiden skal kun findes på én adresse.
        const path = page.slug === 'forside' ? '/' : `/${page.slug}`
        if (seenPaths.has(path)) continue
        seenPaths.add(path)

        const location = escapeXml(`${siteUrl}${path}`)
        const modified = page.updatedAt ? new Date(page.updatedAt) : null
        const lastmod = modified && !Number.isNaN(modified.getTime())
            ? `\n    <lastmod>${modified.toISOString()}</lastmod>`
            : ''

        entries.push(`  <url>\n    <loc>${location}</loc>${lastmod}\n  </url>`)
    }

    setHeader(event, 'Content-Type', 'application/xml; charset=utf-8')

    return [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...entries,
        '</urlset>'
    ].join('\n')
})
