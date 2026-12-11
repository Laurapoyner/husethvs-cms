import { verifyAdminPassword } from '../../utils/adminPassword.js'
import { getAdminCredentials } from '../../utils/adminCredentials.js'

import {
    checkLoginRateLimit,
    recordFailedLogin,
    recordSuccessfulLogin,
    resetLoginAttempts
} from '../../utils/loginRateLimit.js'

export default defineEventHandler(async event => {
    // Behold eksisterende rate limiting.
    await checkLoginRateLimit(event)

    const body = await readBody(event)

    const email = body?.email
    const password = body?.password

    const adminEmail = process.env.ADMIN_EMAIL

    if (!adminEmail) {
        throw createError({
            statusCode: 503,
            statusMessage:
                'Administratorlogin er ikke konfigureret.'
        })
    }

    const credentials = await getAdminCredentials()

    const validEmail =
        typeof email === 'string' &&
        email === adminEmail

    const validPassword = await verifyAdminPassword(
        password,
        credentials.passwordHash
    )

    if (!validEmail || !validPassword) {
        // Loginloggen gemmer kun maskeret e-mail.
        // Adgangskoden sendes aldrig til logfunktionen.
        await recordFailedLogin(event, email)

        throw createError({
            statusCode: 401,
            statusMessage:
                'Forkert e-mail eller adgangskode'
        })
    }

    await setUserSession(event, {
        user: {
            email: adminEmail,
            role: 'admin',
            credentialVersion: credentials.version
        }
    })

    await resetLoginAttempts(event)
    await recordSuccessfulLogin(event, email)

    return { success: true }
})