
import { getDatabase } from '../utils/mongodb.js'
import {
    normalizeSiteSettings
} from '../utils/siteSettings.js'

export default defineEventHandler(async () => {
    const db = await getDatabase()

    // Én fælles indstillingspost pr. hjemmeside.
    const settings = await db
        .collection('siteSettings')
        .findOne({ _id: 'main' })

    return normalizeSiteSettings(settings ?? {})
})
