
import { verifyAdminPassword } from '../../utils/verifyAdminPassword.js'

import {
    checkLoginRateLimit,
    recordFailedLogin,
    resetLoginAttempts
} from '../../utils/loginRateLimit.js'

export default defineEventHandler(async (event) => {

    // Kontrollerer om IP-adressen er blokeret
    checkLoginRateLimit(event)

    // Henter loginoplysninger
    const body = await readBody(event)
    const email = body?.email
    const password = body?.password

    // Henter administratorens oplysninger fra .env
    const adminEmail = process.env.ADMIN_EMAIL
    const passwordHash = process.env.ADMIN_PASSWORD_HASH

    if (!adminEmail || !passwordHash) {
        throw createError({
            statusCode: 500,
            statusMessage: 'Login er ikke konfigureret'
        })
    }

    // Kontrollerer loginoplysningerne
    const validEmail =
        typeof email === 'string' && email === adminEmail

    const validPassword =
        typeof password === 'string' &&
        verifyAdminPassword(password, passwordHash)

    if (!validEmail || !validPassword) {

        // Registrerer mislykket loginforsøg
        recordFailedLogin(event)

        throw createError({
            statusCode: 401,
            statusMessage: 'Forkert e-mail eller adgangskode'
        })
    }

    // Opretter session ved korrekt login
    await setUserSession(event, {
        user: {
            email: adminEmail,
            role: 'admin'
        }
    })

    // Nulstiller antallet af mislykkede forsøg
    resetLoginAttempts(event)

    return { success: true }
})
