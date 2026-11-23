
export default defineNuxtConfig({
    modules: ['nuxt-auth-utils', 'nuxt-security'],

    compatibilityDate: '2025-07-15',

    devtools: { enabled: true },

    css: ['~/assets/css/main.css'],

    security: {
        // Deaktiverer rate limiting globalt
        rateLimiter: false
    }
})
