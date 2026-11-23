
import { verifyAdminPassword } from '../../utils/verifyAdminPassword.js'

export default defineEventHandler(async (event) => {
    // Læser loginoplysningerne fra requesten
    const body = await readBody(event)

    const email = body?.email
    const password = body?.password

    // Henter administratoroplysninger fra .env
    const adminEmail = process.env.ADMIN_EMAIL
    const passwordHash = process.env.ADMIN_PASSWORD_HASH

    // Kontrollerer serverens konfiguration
    if (!adminEmail || !passwordHash) {
        throw createError({
            statusCode: 500,
            statusMessage: 'Login er ikke konfigureret'
        })
    }

    // Kontrollerer e-mail og adgangskode
    const validEmail =
        typeof email === 'string' && email === adminEmail

    const validPassword =
        typeof password === 'string' &&
        verifyAdminPassword(password, passwordHash)

    if (!validEmail || !validPassword) {
        throw createError({
            statusCode: 401,
            statusMessage: 'Forkert e-mail eller adgangskode'
        })
    }

 
    // Opretter en session efter korrekt login
    await setUserSession(event, {
        user: {
            email: adminEmail,
            role: 'admin'
        }
    })

    // Fortæller frontend, at login lykkedes
    return { success: true }

})
