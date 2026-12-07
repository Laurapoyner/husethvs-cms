
import { getRequestURL } from 'h3'
import { requireAdmin } from '../utils/requireAdmin.js'

export default defineEventHandler(async (event) => {
    const path = getRequestURL(event).pathname

    // Denne middleware beskytter kun admin-API'er.
    // Administratorsiderne beskyttes af Nuxt middleware.
    const isAdminApi =
        path === '/api/admin' ||
        path.startsWith('/api/admin/')

    if (!isAdminApi) return

    // Beskyttede API-svar må ikke caches.
    setResponseHeader(
        event,
        'Cache-Control',
        'private, no-store'
    )

    try {
        // Genbrug den eksisterende adgangskontrol.
        // Den kontrollerer administratorsessionen.
        await requireAdmin(event)

    } catch (error) {
        const status = Number(
            error?.statusCode ?? error?.status
        )

        // Manglende login eller rettigheder
        // skal ikke afsløre, om API'et findes.
        if (status === 401 || status === 403) {
            throw createError({
                statusCode: 404,
                statusMessage: 'Siden findes ikke'
            })
        }

        // Reelle serverfejl skal ikke skjules som 404.
        throw error
    }
})
