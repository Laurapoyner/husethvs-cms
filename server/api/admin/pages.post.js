
import { getDatabase } from '../../utils/mongodb.js'
import { requireAdmin } from '../../utils/requireAdmin.js'

// Ved oprettelse må frontend kun sende disse felter.
const allowedFields = ['title', 'slug']

// Adresser, der bruges af selve systemet.
const reservedSlugs = [
    'admin',
    'api',
    '_nuxt',
    '_ipx'
]

function badRequest(message) {
    throw createError({
        statusCode: 400,
        statusMessage: message
    })
}

export default defineEventHandler(async event => {
    // 1. Kun administratorer må oprette sider.
    await requireAdmin(event)

    // 2. Hent data fra requestet.
    const body = await readBody(event)

    // Body skal være et almindeligt objekt.
    if (
        !body ||
        typeof body !== 'object' ||
        Array.isArray(body)
    ) {
        badRequest('Ugyldige sideoplysninger.')
    }

    // 3. Afvis felter, som ikke hører til oprettelse.
    // Det forhindrer blandt andet mass assignment.
    const unknownFields = Object.keys(body).filter(
        field => !allowedFields.includes(field)
    )

    if (unknownFields.length > 0) {
        badRequest(
            'Requestet indeholder felter, der ikke er tilladt.'
        )
    }

    // 4. Kontrollér sidens titel.
    if (typeof body.title !== 'string') {
        badRequest('Sidens titel skal være tekst.')
    }

    const title = body.title.trim()

    if (!title || title.length > 200) {
        badRequest(
            'Sidens titel skal være mellem 1 og 200 tegn.'
        )
    }

    // 5. Kontrollér sidens URL.
    if (typeof body.slug !== 'string') {
        badRequest('Sidens URL skal være tekst.')
    }

    const slug = body.slug.trim()

    // Kun små bogstaver, tal og bindestreger.
    if (
        !slug ||
        slug.length > 200 ||
        !/^[a-z0-9-]+$/.test(slug)
    ) {
        badRequest(
            'URL må kun indeholde små bogstaver, tal og bindestreger.'
        )
    }

    // Beskyt systemets eksisterende routes.
    if (reservedSlugs.includes(slug)) {
        badRequest('Denne URL er reserveret.')
    }

    // 6. Hent MongoDB.
    const db = await getDatabase()
    const pages = db.collection('pages')

    // Kontrollér om URL'en allerede findes.
    const existing = await pages.findOne({ slug })

    if (existing) {
        throw createError({
            statusCode: 409,
            statusMessage: 'URL findes allerede.'
        })
    }

    // 7. Opret siden med faste, sikre standardværdier.
    // Administratoren kan først redigere moduler bagefter.
    const now = new Date()

    const page = {
        title,
        slug,
        showInNavigation: false,
        status: 'draft',
        seo: {
            title: '',
            description: ''
        },
        sections: [],
        createdAt: now,
        updatedAt: now
    }

    // Vi bruger IKKE ...body, fordi det kunne
    // tillade utilsigtede felter i databasen.
    try {
        const result = await pages.insertOne(page)

        return {
            success: true,
            id: result.insertedId.toString()
        }
    } catch (error) {
        // Hvis MongoDB har et unikt indeks på slug,
        // håndteres samtidige dubletforsøg også her.
        if (error?.code === 11000) {
            throw createError({
                statusCode: 409,
                statusMessage: 'URL findes allerede.'
            })
        }

        throw error
    }
})
