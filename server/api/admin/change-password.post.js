
import { getDatabase } from '../../utils/mongodb.js'

import {
    requireAdmin
} from '../../utils/requireAdmin.js'

import {
    verifyAdminPassword,
    meetsNewPasswordRequirements,
    passwordWithinTechnicalLimit
} from '../../utils/adminPassword.js'

import {
    getAdminCredentials,
    saveAdminPassword
} from '../../utils/adminCredentials.js'

const MAX_WRONG = 5
const WINDOW_MS = 15 * 60 * 1000

export default defineEventHandler(async event => {
    // Kun en indlogget administrator.
    await requireAdmin(event)

    setResponseHeader(
        event,
        'Cache-Control',
        'no-store'
    )

    const body = await readBody(event)

    const currentPassword = body?.currentPassword
    const newPassword = body?.newPassword

    // Kontrollér nuværende kode som input.
    if (
        !passwordWithinTechnicalLimit(currentPassword) ||
        !currentPassword
    ) {
        throw createError({
            statusCode: 400,
            statusMessage:
                'Ugyldig nuværende adgangskode.'
        })
    }

    // De samme adgangskodekrav som i formularen.
    if (!meetsNewPasswordRequirements(newPassword)) {
        throw createError({
            statusCode: 400,
            statusMessage:
                'Den nye adgangskode skal have mindst 15 tegn, et stort bogstav og et specialtegn.'
        })
    }

    // Den nye kode skal være forskellig.
    if (currentPassword === newPassword) {
        throw createError({
            statusCode: 400,
            statusMessage:
                'Vælg en ny adgangskode, der er forskellig fra den nuværende.'
        })
    }

    const db = await getDatabase()

    const attempts = db.collection(
        'adminPasswordChangeAttempts'
    )

    // Slet udløbne begrænsninger automatisk.
    await attempts.createIndex(
        { expiresAt: 1 },
        { expireAfterSeconds: 0 }
    )

    const now = new Date()

    const limit = await attempts.findOne({
        _id: 'primary'
    })

    // Blokering ved gentagne forkerte adgangskoder.
    if (
        limit?.count >= MAX_WRONG &&
        limit.expiresAt instanceof Date &&
        limit.expiresAt > now
    ) {
        throw createError({
            statusCode: 429,
            statusMessage:
                'For mange forsøg. Prøv igen senere.'
        })
    }

    // Hent og verificér den nuværende adgangskode.
    const credentials = await getAdminCredentials()

    const valid = await verifyAdminPassword(
        currentPassword,
        credentials.passwordHash
    )

    if (!valid) {
        // Opdatér antallet af forkerte forsøg.
        await attempts.findOneAndUpdate(
            { _id: 'primary' },
            [
                {
                    $set: {
                        count: {
                            $cond: [
                                { $gt: ['$expiresAt', now] },
                                {
                                    $add: [
                                        { $ifNull: ['$count', 0] },
                                        1
                                    ]
                                },
                                1
                            ]
                        },
                        expiresAt: {
                            $cond: [
                                { $gt: ['$expiresAt', now] },
                                '$expiresAt',
                                new Date(
                                    now.getTime() + WINDOW_MS
                                )
                            ]
                        }
                    }
                }
            ],
            {
                upsert: true,
                returnDocument: 'after'
            }
        )

        throw createError({
            statusCode: 400,
            statusMessage:
                'Den nuværende adgangskode er forkert.'
        })
    }

    // Opret og gem den nye saltede hash.
    const changed = await saveAdminPassword(
        credentials,
        newPassword
    )

    if (!changed) {
        throw createError({
            statusCode: 409,
            statusMessage:
                'Adgangskoden blev ændret andetsteds. Log ind igen.'
        })
    }

    // Log kun hændelsen, aldrig adgangskoden.
    try {
        const audit = db.collection(
            'adminSecurityEvents'
        )

        await audit.createIndex(
            { createdAt: 1 },
            {
                expireAfterSeconds:
                    30 * 24 * 60 * 60
            }
        )

        await audit.insertOne({
            createdAt: new Date(),
            type: 'password_changed',
            adminId: 'primary'
        })
    } catch (error) {
        console.error(
            'Kunne ikke registrere password_changed:',
            error?.name ?? 'ukendt fejl'
        )
    }

    // Ryd forsøgstælleren efter vellykket ændring.
    await attempts.deleteOne({ _id: 'primary' })

    // Afslut sessionen.
    await clearUserSession(event)

    return { success: true }
})
