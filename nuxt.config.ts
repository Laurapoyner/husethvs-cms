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
        '~/assets/css/main.css',

        '@fontsource-variable/inter/index.css',
        '@fontsource-variable/montserrat/index.css',

        '@fontsource/poppins/400.css',
        '@fontsource/poppins/500.css',
        '@fontsource/poppins/600.css',
        '@fontsource/poppins/700.css',

        '@fontsource-variable/playfair-display/index.css',
        '@fontsource-variable/lora/index.css'
    ],

    runtimeConfig: {
        public: {
            // Angives via NUXT_PUBLIC_SITE_URL.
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