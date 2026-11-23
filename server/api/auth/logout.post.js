
export default defineEventHandler(async (event) => {
    // Fjerner den aktuelle brugers session
    await clearUserSession(event)

    return { success: true }
})
