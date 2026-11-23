
import { getRequestIP, createError } from 'h3'

// Gemmer mislykkede loginforsøg midlertidigt
const attempts = new Map()

const MAX_ATTEMPTS = 5
const BLOCK_TIME = 15 * 60 * 1000 // 15 minutter

// Finder brugerens IP-adresse
function getClientIP(event) {
    return getRequestIP(event) || 'unknown'
}

// Kontrollerer om brugeren er blokeret
export function checkLoginRateLimit(event) {
    const ip = getClientIP(event)
    const attempt = attempts.get(ip)

    if (!attempt) return

    // Nulstiller tælleren efter 15 minutter
    if (Date.now() >= attempt.expires) {
        attempts.delete(ip)
        return
    }

    if (attempt.count >= MAX_ATTEMPTS) {
        throw createError({
            statusCode: 429,
            statusMessage: 'For mange loginforsøg'
        })
    }
}

// Registrerer et mislykket loginforsøg
export function recordFailedLogin(event) {
    const ip = getClientIP(event)
    const current = attempts.get(ip)

    if (!current || Date.now() >= current.expires) {
        attempts.set(ip, {
            count: 1,
            expires: Date.now() + BLOCK_TIME
        })
        return
    }

    current.count++
}

// Nulstiller tælleren efter korrekt login
export function resetLoginAttempts(event) {
    attempts.delete(getClientIP(event))
}
