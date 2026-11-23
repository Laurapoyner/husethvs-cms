
import { requireAdmin } from '../../utils/requireAdmin.js'

export default defineEventHandler(async (event) => {
    // Kontrollerer administratorens session
    const admin = await requireAdmin(event)

    // Returnerer kun data ved gyldig adgang
    return {
        success: true,
        message: 'Du har adgang til admin-API',
        role: admin.role
    }
})
