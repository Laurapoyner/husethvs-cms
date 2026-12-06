
import { isIP } from 'node:net'
import {
    getRequestIP,
    getRequestHeader,
    createError
} from 'h3'
import { getDatabase } from './mongodb.js'

const MAX_ATTEMPTS = 5
const WINDOW_MS = 15 * 60 * 1000
const LOG_RETENTION_SECONDS = 30 * 24 * 60 * 60

let indexesPromise

// Gem kun en maskeret e-mail i loginhistorikken.
export function maskAttemptedEmail(value) {
    if (typeof value !== 'string') return null

    const email = value.trim().toLowerCase()

    if (
        email.length > 254 ||
        !/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email)
    ) {
        return null
    }

    const [localPart, domain] = email.split('@')

    return `${localPart.slice(0, 2)}***@${domain}`
}

// Opret MongoDB-indekser.
// Loginlogs slettes efter 30 dage.
// Udløbne tællere slettes automatisk.
async function securityCollections() {
    const db = await getDatabase()

    if (!indexesPromise) {
        indexesPromise = Promise.all([
            db.collection('loginEvents').createIndex(
                { createdAt: 1 },
                {
                    expireAfterSeconds:
                        LOG_RETENTION_SECONDS
                }
            ),

            db.collection('loginEvents').createIndex({
                createdAt: -1
            }),

            db.collection('loginAttempts').createIndex(
                { expiresAt: 1 },
                { expireAfterSeconds: 0 }
            )
        ]).catch(error => {
            indexesPromise = null
            throw error
        })
    }

    await indexesPromise

    return {
        logs: db.collection('loginEvents'),
        limits: db.collection('loginAttempts')
    }
}

// Kontrollér, om en værdi faktisk er en IP-adresse.
function validIP(value) {
    return typeof value === 'string' &&
        isIP(value.trim())
        ? value.trim()
        : null
}

// Find IP og land.
function clientInfo(event) {
    const onRender = process.env.RENDER === 'true'

    // IP-header fra Cloudflare, når siden kører på Render.
    const cloudflareIP = onRender
        ? validIP(
            getRequestHeader(event, 'cf-connecting-ip')
        )
        : null

    // Fallback til den lokale serverforbindelse.
    const socketIP = validIP(
        event.node?.req?.socket?.remoteAddress
    )

    const h3IP = validIP(getRequestIP(event))

    const ip = cloudflareIP || socketIP || h3IP

    // VIGTIGT:
    // Hvis IP'en ikke findes, skal forsøget
    // STADIG tælle med i rate limiting.
    const rateLimitKey = ip || 'unknown'

    const rawCountry =
        onRender && cloudflareIP
            ? getRequestHeader(event, 'cf-ipcountry')
            : null

    const country =
        typeof rawCountry === 'string' &&
            /^[A-Z]{2}$/.test(rawCountry.toUpperCase()) &&
            !['XX', 'T1'].includes(
                rawCountry.toUpperCase()
            )
            ? rawCountry.toUpperCase()
            : null

    return { ip, country, rateLimitKey }
}

// Kontrollér rate limiting FØR login.
// Ingen undtagelse ved ukendt IP.
export async function checkLoginRateLimit(event) {
    const { rateLimitKey } = clientInfo(event)

    const { limits } = await securityCollections()

    const limit = await limits.findOne({
        _id: rateLimitKey
    })

    if (
        limit?.count >= MAX_ATTEMPTS &&
        limit.expiresAt instanceof Date &&
        limit.expiresAt > new Date()
    ) {
        throw createError({
            statusCode: 429,
            statusMessage:
                'For mange loginforsøg. Prøv igen senere.'
        })
    }
}

// Registrér en forkert e-mail eller adgangskode.
export async function recordFailedLogin(
    event,
    attemptedEmail
) {
    const {
        ip,
        country,
        rateLimitKey
    } = clientInfo(event)

    const { logs, limits } = await securityCollections()

    const now = new Date()

    // Opdatér ALTID tælleren i MongoDB.
    // Operationen er atomisk på dette dokument.
    const after = await limits.findOneAndUpdate(
        { _id: rateLimitKey },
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

    // Fortsæt ikke, hvis tælleren ikke kan læses.
    if (
        !after ||
        typeof after.count !== 'number' ||
        !(after.expiresAt instanceof Date)
    ) {
        throw createError({
            statusCode: 503,
            statusMessage:
                'Loginbeskyttelsen er midlertidigt utilgængelig.'
        })
    }

    const blocked = after.count >= MAX_ATTEMPTS

    // Samme tidspunkt for de fem forsøg
    // inden for dette rate-limit-interval.
    const windowStartedAt = new Date(
        after.expiresAt.getTime() - WINDOW_MS
    )

    await logs.insertOne({
        createdAt: now,
        windowStartedAt,

        result: 'failed',

        ip,
        country,
        blocked,

        // Gem aldrig den oprindelige e-mail
        // eller den indtastede adgangskode.
        emailMasked: maskAttemptedEmail(
            attemptedEmail
        )
    })
}

// Nulstil tælleren efter korrekt login.
export async function resetLoginAttempts(event) {
    const { rateLimitKey } = clientInfo(event)

    const { limits } = await securityCollections()

    await limits.deleteOne({
        _id: rateLimitKey
    })
}

// Godkendte login er selvstændige hændelser.
export async function recordSuccessfulLogin(
    event,
    attemptedEmail
) {
    const { ip, country } = clientInfo(event)

    const { logs } = await securityCollections()

    await logs.insertOne({
        createdAt: new Date(),

        result: 'success',

        ip,
        country,
        blocked: false,

        emailMasked: maskAttemptedEmail(
            attemptedEmail
        )
    })
}
