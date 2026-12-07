
export default defineEventHandler((event) => {
    const path = getRequestURL(event).pathname

    // Beskyt administrative API'er samt login og logout
    const protectedRoute =
        path.startsWith('/api/admin/') ||
        path === '/api/auth/login' ||
        path === '/api/auth/logout'

    if (!protectedRoute) return

    const method =
        event.node?.req?.method ?? event.req?.method

    // Kontroller kun anmodninger, der kan ændre data
    if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
        return
    }

    // Browseren angiver, hvor anmodningen kommer fra
    const fetchSite = getRequestHeader(event, 'sec-fetch-site')
    const origin = getRequestHeader(event, 'origin')

    // Moderne browsere: tillad kun samme origin
    if (fetchSite === 'same-origin') return

    // Afvis kendte fremmede origins og same-site origins
    if (fetchSite) {
        throw createError({
            statusCode: 403,
            statusMessage: 'CSRF: Adgang nægtet'
        })
    }

    // Fallback til klienter uden Sec-Fetch-Site
    const expectedOrigin = getRequestURL(event, {
        xForwardedProto: true
    }).origin

    if (origin === expectedOrigin) return

    throw createError({
        statusCode: 403,
        statusMessage: 'CSRF: Adgang nægtet'
    })
})
