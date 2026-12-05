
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

// Opret indeks til automatisk sletning.
// MongoDB sletter loginlogs efter 30 dage
// og udløbne blokeringer efter 15 minutter.
async function securityCollections() {
    const db = await getDatabase()

    if (!indexesPromise) {
        indexesPromise = Promise.all([
            db.collection('loginEvents').createIndex(
                { createdAt: 1 },
                { expireAfterSeconds: LOG_RETENTION_SECONDS }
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

// Find klientens IP-adresse.
// På Render bruger vi Cloudflares proxy-header.
// Lokalt læser vi forbindelsens IP-adresse.
function clientInfo(event) {
    const onRender = process.env.RENDER === 'true'

    const cloudflareIP = onRender
        ? getRequestHeader(event, 'cf-connecting-ip')
        : null

    const socketIP = getRequestIP(event)

    const ip = isIP(cloudflareIP || '')
        ? cloudflareIP
        : (
            isIP(socketIP || '')
                ? socketIP
                : null
        )

    // Land må kun komme fra den betroede proxy.
    // Headeren er ikke garanteret på alle requests.
    const rawCountry =
        onRender && isIP(cloudflareIP || '')
            ? getRequestHeader(event, 'cf-ipcountry')
            : null

    const country =
        typeof rawCountry === 'string' &&
            /^[A-Z]{2}$/.test(rawCountry.toUpperCase()) &&
            !['XX', 'T1'].includes(rawCountry.toUpperCase())
            ? rawCountry.toUpperCase()
            : null

    return { ip, country }
}

// Kontrollér om IP-adressen er blokeret.
export async function checkLoginRateLimit(event) {
    const { ip } = clientInfo(event)

    if (!ip) return

    const { limits } = await securityCollections()

    const limit = await limits.findOne({
        _id: ip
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

// Registrér et mislykket login.
// Opdateringen af tælleren sker atomisk i MongoDB.
export async function recordFailedLogin(event) {
    const { ip, country } = clientInfo(event)

    const { logs, limits } = await securityCollections()

    const now = new Date()
    let blocked = false

    if (ip) {
        const after = await limits.findOneAndUpdate(
            { _id: ip },
            [
                {
                    $set: {
                        // Start et nyt vindue, når det gamle
                        // er udløbet. Ellers øges tælleren.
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

        blocked = (after?.count ?? 0) >= MAX_ATTEMPTS
    }

    // Gem aldrig adgangskode eller indtastet e-mail.
    await logs.insertOne({
        createdAt: now,
        result: 'failed',
        ip,
        country,
        blocked
    })
}

// Nulstil tælleren efter korrekt login.
export async function resetLoginAttempts(event) {
    const { ip } = clientInfo(event)

    if (!ip) return

    const { limits } = await securityCollections()

    await limits.deleteOne({
        _id: ip
    })
}

// Registrér et succesfuldt login.
export async function recordSuccessfulLogin(event) {
    const { ip, country } = clientInfo(event)

    const { logs } = await securityCollections()

    await logs.insertOne({
        createdAt: new Date(),
        result: 'success',
        ip,
        country,
        blocked: false
    })
}
