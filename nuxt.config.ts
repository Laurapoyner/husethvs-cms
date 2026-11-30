
export default defineNuxtConfig({
    modules: [
        'nuxt-auth-utils',
        'nuxt-security'
    ],

    compatibilityDate: '2025-07-15',

    devtools: {
        enabled: true
    },

    css: [
        '~/assets/css/main.css'
    ],

    runtimeConfig: {
        public: {
            // Angives via NUXT_PUBLIC_SITE_URL
            // på den server, hvor siden kører.
            siteUrl: ''
        }
    },

    security: {
        rateLimiter: false,

        headers: {
            contentSecurityPolicy: {
                'img-src': [
                    "'self'",
                    'data:',
                    'https://www.husethvs.dk',
                    'https://placehold.co'
                ]
            }
        }
    }
})
