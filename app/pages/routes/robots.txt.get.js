
export default defineEventHandler((event) => {
    const config = useRuntimeConfig(event)

    const siteUrl = (
        config.public.siteUrl ||
        getRequestURL(event).origin
    ).replace(/\/+$/, '')

    setHeader(
        event,
        'Content-Type',
        'text/plain; charset=utf-8'
    )

    return [
        'User-agent: *',
        'Disallow: /admin',
        'Disallow: /api/',
        '',
        `Sitemap: ${siteUrl}/sitemap.xml`,
        ''
    ].join('\n')
})
