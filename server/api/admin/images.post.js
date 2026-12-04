
import { Binary } from 'mongodb'
import { getDatabase } from '../../utils/mongodb.js'
import { requireAdmin } from '../../utils/requireAdmin.js'

// Maksimal billedstørrelse: 5 MB
const maxFileSize = 5 * 1024 * 1024

// Kontrollerer filens faktiske format
function getImageType(data) {
    // JPEG
    if (
        data.length >= 3 &&
        data[0] === 0xff &&
        data[1] === 0xd8 &&
        data[2] === 0xff
    ) {
        return 'image/jpeg'
    }

    // PNG
    const pngSignature = '89504e470d0a1a0a'
    if (data.subarray(0, 8).toString('hex') === pngSignature) {
        return 'image/png'
    }

    // WebP
    if (
        data.length >= 12 &&
        data.toString('ascii', 0, 4) === 'RIFF' &&
        data.toString('ascii', 8, 12) === 'WEBP'
    ) {
        return 'image/webp'
    }

    return null
}

export default defineEventHandler(async (event) => {
    // Kun administratorer må uploade billeder
    await requireAdmin(event)

    // Modtager filen fra formularen
    const parts = await readMultipartFormData(event)
    const files = parts?.filter(part => part.name === 'file')

    if (!files || files.length !== 1) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Vælg ét billede'
        })
    }

    const file = files[0]

    // Kontrollerer filstørrelsen
    if (
        !file.data?.length ||
        file.data.length > maxFileSize
    ) {
        throw createError({
            statusCode: 413,
            statusMessage: 'Billedet må højst fylde 5 MB'
        })
    }

    // Kontrollerer indholdet, ikke kun filnavnet
    const contentType = getImageType(file.data)

    if (!contentType || file.type !== contentType) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Ugyldigt billedformat'
        })
    }

    // Henter vores MongoDB-database
    const db = await getDatabase()

    // Gemmer billedet i en separat collection
    const result = await db.collection('images').insertOne({
        filename: file.filename ?? 'image',
        contentType,

        // Gemmer de binære billeddata
        data: new Binary(file.data),

        size: file.data.length,
        createdAt: new Date()
    })

    // Returnerer ID'et på det gemte billede
    return {
        success: true,
        imageId: result.insertedId.toString()
    }
})
