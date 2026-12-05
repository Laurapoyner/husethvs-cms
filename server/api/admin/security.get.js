
import { getDatabase } from '../../utils/mongodb.js'
import { requireAdmin } from '../../utils/requireAdmin.js'

export default defineEventHandler(async event => {

    // Kun administrator må se loginhistorikken.
    await requireAdmin(event)

    // Undgå cache af følsomme oplysninger.
    setResponseHeader(
        event,
        'Cache-Control',
        'no-store'
    )

    const db = await getDatabase()
    const collection = db.collection('loginEvents')

    const since = new Date(
        Date.now() - 7 * 24 * 60 * 60 * 1000
    )

    const [
        events,
        failedLast7Days,
        successfulLast7Days
    ] = await Promise.all([

        // Kun nødvendige felter og maks. 50 hændelser.
        collection.find(
            {},
            {
                projection: {
                    createdAt: 1,
                    result: 1,
                    ip: 1,
                    country: 1,
                    blocked: 1
                }
            }
        )
            .sort({ createdAt: -1 })
            .limit(50)
            .toArray(),

        collection.countDocuments({
            result: 'failed',
            createdAt: { $gte: since }
        }),

        collection.countDocuments({
            result: 'success',
            createdAt: { $gte: since }
        })
    ])

    return {
        retentionDays: 30,

        summary: {
            failedLast7Days,
            successfulLast7Days
        },

        events: events.map(item => ({
            id: item._id.toString(),
            createdAt: item.createdAt,
            result: item.result,
            ip: item.ip ?? null,
            country: item.country ?? null,
            blocked: item.blocked === true
        }))
    }
})
