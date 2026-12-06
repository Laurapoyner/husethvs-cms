
export default defineNuxtRouteMiddleware(() => {
    // Fejlsiden skal kunne vises uden en ny kontrol.
    if (useError().value) return

    // Den globale middleware har allerede
    // hentet administratorsessionen.
    const {
        loggedIn,
        user
    } = useUserSession()

    // Administrator har adgang.
    if (
        loggedIn.value &&
        user.value?.role === 'admin'
    ) {
        return
    }

    // Alle andre ser en almindelig 404.
    // Ingen redirect til login.
    return abortNavigation(createError({
        statusCode: 404,
        statusMessage: 'Siden findes ikke',
        fatal: true
    }))
})
