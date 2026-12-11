import { getDatabase } from '../utils/mongodb.js'

export default defineEventHandler(async () => {
    // Henter databasen.
    const db = await getDatabase()

    // Henter publicerede sider i navigationen.
    const pages = await db.collection('pages')
        .find({
            showInNavigation: true,
            status: 'published'
        })
        .project({
            title: 1,
            slug: 1,
            navigationOrder: 1,
            _id: 0
        })
        .toArray()

    // Sorterer menupunkterne.
    pages.sort((a, b) => {
        const first = Number.isInteger(a.navigationOrder)
            ? a.navigationOrder
            : Number.MAX_SAFE_INTEGER

        const second = Number.isInteger(b.navigationOrder)
            ? b.navigationOrder
            : Number.MAX_SAFE_INTEGER

        return first - second
    })

    // Omdanner siderne til menupunkter.
    return pages.map(page => ({
        label: page.title,
        path: page.slug ? `/${page.slug}` : '/'
    }))
})