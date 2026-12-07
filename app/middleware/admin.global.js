

export default defineNuxtRouteMiddleware(async (to) => {
    // Undgå at kontrollere adgangen igen,
    // mens Nuxt allerede viser en fejlside.
    if (useError().value) return

    const path = to.path

    // Kontrollér kun administratorområdet.
    const isAdminPath =
        path === '/admin' ||
        path.startsWith('/admin/')

    if (!isAdminPath) return

    // Login er den eneste offentlige administratorside.
    const isLoginPage =
        path === '/admin/login' ||
        path === '/admin/login/'

    if (isLoginPage) return

    // Hent den aktuelle administratorsession.
    const {
        loggedIn,
        user,
        fetch
    } = useUserSession()

    await fetch()

    // Administratoren må fortsætte.
    if (
        loggedIn.value &&
        user.value?.role === 'admin'
    ) {
        return
    }

    // Vis den samme 404 som ved ukendte sider.
    // Send aldrig automatisk til /admin/login.
    return abortNavigation(createError({
        statusCode: 404,
        statusMessage: 'Siden findes ikke',
        fatal: true
    }))
})
