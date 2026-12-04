
import { scryptSync, timingSafeEqual } from 'node:crypto'

// Kontrollerer en adgangskode mod en gemt hash
export function verifyAdminPassword(password, storedHash) {
    try {
        // Henter salt og hash fra den gemte værdi
        const [salt, hash] = storedHash.split(':')

        if (!salt || !hash) return false

        // Hasher den indtastede adgangskode
        const inputHash = scryptSync(password, salt, 64)

        // Konverterer den gemte hash til bytes
        const savedHash = Buffer.from(hash, 'hex')

        // Sammenligner sikkert de to hashes
        if (inputHash.length !== savedHash.length) return false

        return timingSafeEqual(inputHash, savedHash)
    } catch {
        return false
    }
}
