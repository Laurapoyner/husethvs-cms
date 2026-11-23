
import { getDatabase } from '../utils/mongodb.js'

export default defineEventHandler(async () => {
    // Henter databasen
    const db = await getDatabase()

    // Henter kun publicerede sider, der skal vises i menuen
    const pages = await db.collection('pages')
        .find({
            showInNavigation: true,
            status: 'published'
        })
        .project({
            title: 1,
            slug: 1,
            _id: 0
        })
        .toArray()

    // Omdanner siderne til menupunkter
    return pages.map(page => ({
        label: page.title,
        path: page.slug ? `/${page.slug}` : '/'
    }))
})
