
export default defineEventHandler(async (event) => {
    // Henter den aktuelle brugers session
    const session = await getUserSession(event)

    // Returnerer kun nødvendige oplysninger
    return {
        loggedIn: Boolean(session.user),
        user: session.user ?? null
    }
})
