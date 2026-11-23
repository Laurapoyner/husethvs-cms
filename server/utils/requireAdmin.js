
// Kontrollerer om brugeren er administrator
export async function requireAdmin(event) {
    // Kræver en gyldig session
    const session = await requireUserSession(event)

    // Kontrollerer administratorrollen
    if (session.user?.role !== 'admin') {
        throw createError({
            statusCode: 403,
            statusMessage: 'Adgang nægtet'
        })
    }

    return session.user
}
