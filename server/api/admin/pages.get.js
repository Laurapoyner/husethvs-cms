
import { getDatabase } from '../../utils/mongodb.js'
import { requireAdmin } from '../../utils/requireAdmin.js'

export default defineEventHandler(async (event) => {
    // Kontrollerer administratorens adgang
    await requireAdmin(event)

    // Henter databasen
    const db = await getDatabase()

    // Henter alle sider fra pages-collection
    const pages = await db.collection('pages')
        .find({})
        .toArray()

    return pages
})
