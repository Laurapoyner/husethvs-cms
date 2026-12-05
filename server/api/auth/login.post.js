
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

    // Kontrollér blokering inden password behandles.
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

    // Samme adgangskodekontrol som tidligere.
    const validEmail =
        typeof email === 'string' &&
        email === adminEmail

    const validPassword =
        typeof password === 'string' &&
        verifyAdminPassword(password, passwordHash)

    if (!validEmail || !validPassword) {

        // NYT: Gem forsøget i MongoDB.
        await recordFailedLogin(event)

        throw createError({
            statusCode: 401,
            statusMessage: 'Forkert e-mail eller adgangskode'
        })
    }

    // Behold eksisterende administratorsession.
    await setUserSession(event, {
        user: {
            email: adminEmail,
            role: 'admin'
        }
    })

    // NYT: Nulstil tæller og registrér godkendt login.
    await resetLoginAttempts(event)
    await recordSuccessfulLogin(event)

    return { success: true }
})
