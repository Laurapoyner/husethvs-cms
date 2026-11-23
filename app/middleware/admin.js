
export default defineNuxtRouteMiddleware(async () => {
    // Bruger Nuxts sessionfunktion
    const { loggedIn, user, fetch } = useUserSession()

    // Henter den aktuelle session
    await fetch()

    // Kontrollerer om brugeren er administrator
    if (!loggedIn.value || user.value?.role !== 'admin') {
        return navigateTo('/admin/login')
    }
})
