import { getAdminCredentials } from './adminCredentials.js'

export async function requireAdmin(event) {
    // Kræv en administratorsession.
    const session = await requireUserSession(event)

    if (session.user?.role !== 'admin') {
        throw createError({
            statusCode: 403,
            statusMessage: 'Adgang nægtet'
        })
    }

    const credentials = await getAdminCredentials()

    // Eksisterende sessioner er stadig gyldige
    // indtil det første adgangskodeskift.
    const sessionVersion =
        session.user.credentialVersion ?? 'legacy'

    if (sessionVersion !== credentials.version) {
        await clearUserSession(event)

        throw createError({
            statusCode: 401,
            statusMessage:
                'Sessionen er udløbet. Log ind igen.'
        })
    }

    return session.user
}



