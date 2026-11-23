
export default defineNuxtRouteMiddleware(async () => {
    // Undersøger om brugeren har en gyldig session
    const { loggedIn, user } = await $fetch('/api/auth/session')

    // Sender brugeren til login ved manglende adgang
    if (!loggedIn || user?.role !== 'admin') {
        return navigateTo('/admin/login')
    }
})
