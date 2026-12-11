
import {
    randomBytes,
    scrypt,
    timingSafeEqual
} from 'node:crypto'

import { promisify } from 'node:util'

const scryptAsync = promisify(scrypt)

// Eksisterende adgangskoder: salt:hash
const LEGACY = {
    N: 16384,
    r: 8,
    p: 1,
    maxmem: 32 * 1024 * 1024
}

// Nye adgangskoder: stærkere scrypt-konfiguration
const CURRENT = {
    N: 32768,
    r: 8,
    p: 3,
    maxmem: 64 * 1024 * 1024
}

const PREFIX = 'scrypt-v2'

// Intern sikkerhedsgrænse mod ekstremt store requests.
// Det tidligere krav om højst 200 tegn er fjernet.
const MAX_PASSWORD_BYTES = 4096

export function passwordWithinTechnicalLimit(value) {
    return (
        typeof value === 'string' &&
        Buffer.byteLength(value, 'utf8') <= MAX_PASSWORD_BYTES
    )
}

// Central validering af nye adgangskoder.
export function meetsNewPasswordRequirements(password) {
    return (
        passwordWithinTechnicalLimit(password) &&

        // Mindst 15 tegn
        Array.from(password).length >= 15 &&

        // Mindst ét stort bogstav, inkl. Æ, Ø og Å
        /\p{Lu}/u.test(password) &&

        // Mindst ét specialtegn
        /[\p{P}\p{S}]/u.test(password)
    )
}

// Hash den nye adgangskode med et tilfældigt salt.
export async function hashAdminPassword(password) {
    if (!meetsNewPasswordRequirements(password)) {
        throw new Error(
            'Adgangskoden opfylder ikke de valgte krav.'
        )
    }

    const salt = randomBytes(16).toString('hex')

    const hash = await scryptAsync(
        password,
        salt,
        64,
        CURRENT
    )

    return `${PREFIX}$${CURRENT.N}$${CURRENT.r}$${CURRENT.p}$${salt}$${hash.toString('hex')}`
}

// Verificér både gamle og nye adgangskoder.
export async function verifyAdminPassword(
    password,
    storedHash
) {
    if (
        !passwordWithinTechnicalLimit(password) ||
        typeof storedHash !== 'string'
    ) {
        return false
    }

    try {
        let salt
        let hexHash
        let options

        if (storedHash.startsWith(`${PREFIX}$`)) {
            const parts = storedHash.split('$')

            if (
                parts.length !== 6 ||
                parts[1] !== '32768' ||
                parts[2] !== '8' ||
                parts[3] !== '3'
            ) {
                return false
            }

            salt = parts[4]
            hexHash = parts[5]
            options = CURRENT
        } else {
            // Gammelt format: salt:hash
            const parts = storedHash.split(':')

            if (parts.length !== 2) {
                return false
            }

            salt = parts[0]
            hexHash = parts[1]
            options = LEGACY
        }

        if (
            !salt ||
            !/^[0-9a-f]{128}$/i.test(hexHash)
        ) {
            return false
        }

        const calculated = await scryptAsync(
            password,
            salt,
            64,
            options
        )

        const saved = Buffer.from(hexHash, 'hex')

        return timingSafeEqual(calculated, saved)
    } catch {
        return false
    }
}
