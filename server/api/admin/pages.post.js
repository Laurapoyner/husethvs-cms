
import { getDatabase } from '../../utils/mongodb.js'
import { requireAdmin } from '../../utils/requireAdmin.js'

export default defineEventHandler(async (event) => {
    // Kun administratoren må oprette sider
    await requireAdmin(event)

    // Henter sidens oplysninger fra requesten
    const body = await readBody(event)

    // Kontrollerer de nødvendige felter
    if (
        typeof body?.title !== 'string' ||
        !body.title.trim() ||
        typeof body?.slug !== 'string' ||
        !/^[a-z0-9-]*$/.test(body.slug)
    ) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Ugyldig titel eller URL'
        })
    }

    const db = await getDatabase()

    // Kontrollerer om URL'en allerede findes
    const existing = await db.collection('pages')
        .findOne({ slug: body.slug })

    if (existing) {
        throw createError({
            statusCode: 409,
            statusMessage: 'URL findes allerede'
        })
    }

    // Opretter en ny side som kladde
    const page = {
        title: body.title.trim(),
        slug: body.slug,
        showInNavigation: false,
        status: 'draft',
        seo: { title: '', description: '' },
        sections: [],
        createdAt: new Date(),
        updatedAt: new Date()
    }

    // Gemmer siden i MongoDB
    const result = await db.collection('pages').insertOne(page)

    return {
        success: true,
        id: result.insertedId.toString()
    }
})
