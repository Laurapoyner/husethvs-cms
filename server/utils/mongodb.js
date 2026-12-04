
import { MongoClient } from 'mongodb'

// Gemmer forbindelsen, så vi kan genbruge den
let clientPromise

export async function getDatabase() {
    const uri = process.env.MONGODB_URI

    if (!uri) {
        throw new Error('MONGODB_URI mangler i .env')
    }

    // Opretter kun klienten én gang
    if (!clientPromise) {
        const client = new MongoClient(uri)

        clientPromise = client.connect().catch((error) => {
            clientPromise = null
            throw error
        })
    }

    const client = await clientPromise

    // Returnerer databasen til vores API'er
    return client.db('husethvs_cms')
}
