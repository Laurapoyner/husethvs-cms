import { randomBytes } from 'node:crypto'
import { getDatabase } from './mongodb.js'
import { hashAdminPassword } from './adminPassword.js'

const ADMIN_ID = 'primary'

// Hent administratorens aktuelle adgangskode-hash.
export async function getAdminCredentials() {
    const db = await getDatabase()

    const record = await db
        .collection('adminCredentials')
        .findOne({ _id: ADMIN_ID })

    // Når der er gemt en adgangskode i MongoDB,
    // bruges den altid frem for miljøvariablen.
    if (record) {
        if (
            typeof record.passwordHash !== 'string' ||
            !record.passwordHash ||
            typeof record.version !== 'string' ||
            !record.version
        ) {
            throw createError({
                statusCode: 503,
                statusMessage:
                    'Administratorlogin er ikke tilgængeligt.'
            })
        }

        return {
            passwordHash: record.passwordHash,
            version: record.version
        }
    }

    // Kun før det første adgangskodeskift.
    const passwordHash =
        process.env.ADMIN_PASSWORD_HASH

    if (!passwordHash) {
        throw createError({
            statusCode: 503,
            statusMessage:
                'Administratorlogin er ikke konfigureret.'
        })
    }

    return {
        passwordHash,
        version: 'legacy'
    }
}

// Gem en ny adgangskode sikkert i MongoDB.
export async function saveAdminPassword(
    expected,
    newPassword
) {
    const db = await getDatabase()
    const collection = db.collection('adminCredentials')

    const passwordHash =
        await hashAdminPassword(newPassword)

    // Ny version gør gamle administratorsessioner ugyldige.
    const version = randomBytes(16).toString('hex')
    const changedAt = new Date()

    if (expected.version === 'legacy') {
        if (
            expected.passwordHash !==
            process.env.ADMIN_PASSWORD_HASH
        ) {
            return false
        }

        try {
            await collection.insertOne({
                _id: ADMIN_ID,
                passwordHash,
                version,
                changedAt
            })

            return true
        } catch (error) {
            // To samtidige adgangskodeskift.
            if (error?.code === 11000) return false
            throw error
        }
    }

    // Opdatér kun, hvis adgangskoden ikke er ændret
    // siden vi læste den.
    const result = await collection.updateOne(
        {
            _id: ADMIN_ID,
            version: expected.version,
            passwordHash: expected.passwordHash
        },
        {
            $set: {
                passwordHash,
                version,
                changedAt
            }
        }
    )

    return result.matchedCount === 1
}