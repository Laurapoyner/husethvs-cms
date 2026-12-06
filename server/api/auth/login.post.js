
import {
    verifyAdminPassword
} from '../../utils/verifyAdminPassword.js'

import {
    checkLoginRateLimit,
    recordFailedLogin,
    recordSuccessfulLogin,
    resetLoginAttempts
} from '../../utils/loginRateLimit.js'

export default defineEventHandler(async event => {
    // Rate limiting kontrolleres før request-body læses.
    await checkLoginRateLimit(event)

    const body = await readBody(event)

    const email = body?.email
    const password = body?.password

    // Eksisterende administrator fra miljøvariabler.
    const adminEmail = process.env.ADMIN_EMAIL
    const passwordHash = process.env.ADMIN_PASSWORD_HASH

    if (!adminEmail || !passwordHash) {
        throw createError({
            statusCode: 500,
            statusMessage: 'Login er ikke konfigureret'
        })
    }

    const validEmail =
        typeof email === 'string' &&
        email === adminEmail

    const validPassword =
        typeof password === 'string' &&
        verifyAdminPassword(password, passwordHash)

    if (!validEmail || !validPassword) {
        // Sender e-mailen til logfunktionen, som straks
        // maskerer den. Adgangskoden sendes ALDRIG til loggen.
        await recordFailedLogin(event, email)

        throw createError({
            statusCode: 401,
            statusMessage: 'Forkert e-mail eller adgangskode'
        })
    }

    // Behold den eksisterende administratorsession.
    await setUserSession(event, {
        user: {
            email: adminEmail,
            role: 'admin'
        }
    })

    await resetLoginAttempts(event)
    await recordSuccessfulLogin(event, email)

    return { success: true }
})
