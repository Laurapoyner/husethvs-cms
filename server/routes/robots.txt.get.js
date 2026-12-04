
// GET /robots.txt
export default defineEventHandler(event => {
    const config = useRuntimeConfig(event)

    const siteUrl = (
        config.public.siteUrl || getRequestURL(event).origin
    ).replace(/\/+$/, '')

    setHeader(event, 'Content-Type', 'text/plain; charset=utf-8')

    return [
        'User-agent: *',
        'Disallow: /admin',
        'Disallow: /api/',
        // Billeder vises via /api/images/ og skal kunne hentes af søgemaskiner.
        'Allow: /api/images/',
        '',
        `Sitemap: ${siteUrl}/sitemap.xml`,
        ''
    ].join('\n')
})
