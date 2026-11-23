
import { getDatabase } from '../../utils/mongodb.js'
import { requireAdmin } from '../../utils/requireAdmin.js'

export default defineEventHandler(async (event) => {
    // Kun administratoren må teste forbindelsen
    await requireAdmin(event)

    // Henter forbindelsen til MongoDB
    const db = await getDatabase()

    // Sender en ping-kommando til databasen
    await db.command({ ping: 1 })

    return {
        success: true,
        message: 'Forbindelsen til MongoDB virker'
    }
})
