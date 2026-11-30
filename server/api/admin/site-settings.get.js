
import { getDatabase } from '../../utils/mongodb.js'
import { requireAdmin } from '../../utils/requireAdmin.js'
import {
    normalizeSiteSettings
} from '../../utils/siteSettings.js'

export default defineEventHandler(async (event) => {
    await requireAdmin(event)

    const db = await getDatabase()

    const settings = await db
        .collection('siteSettings')
        .findOne({ _id: 'main' })

    return normalizeSiteSettings(settings ?? {})
})
