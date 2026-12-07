<script setup>
    import { computed, ref } from 'vue'

    import '~/assets/css/tokens.css'
    import '~/assets/css/admin-theme.css'
    import '~/assets/css/admin-mobile.css'

    // Administratorsession.
    const { loggedIn, clear } = useUserSession()

    // Hjemmesidens globale indstillinger.
    const { data: siteSettings } = await useFetch(
        '/api/site-settings',
        {
            key: '/api/site-settings'
        }
    )

    const logoUrl = computed(() =>
        siteSettings.value?.logoUrl?.trim() || ''
    )

    const failedLogoUrl = ref('')

    // Vis logoet, hvis det kan indlæses.
    const showLogo = computed(() =>
        Boolean(logoUrl.value) &&
        failedLogoUrl.value !== logoUrl.value
    )

    function handleLogoError() {
        failedLogoUrl.value = logoUrl.value
    }

    // Afslutter administratorsessionen.
    async function handleLogout() {
        try {
            await $fetch('/api/auth/logout', {
                method: 'POST'
            })

            await clear()
            await navigateTo('/admin/login')
        } catch (error) {
            console.error('Logout mislykkedes:', error)
        }
    }

    // Hjemmesidens favicon.
    useHead(() => ({
        link: [
            {
                rel: 'icon',
                href: siteSettings.value?.faviconUrl || '/favicon.ico'
            }
        ]
    }))
</script>

<template>
    <div class="admin-layout">

        <!-- TOPMENU -->
        <header class="admin-header">

            <NuxtLink :to="loggedIn ? '/admin' : '/admin/login'"
                      :aria-label="
                    loggedIn
                        ? 'CMS – Gå til dashboard'
                        : 'CMS – Gå til login'
                "
                      class="admin-brand">

                <!-- LOGO -->
                <template v-if="showLogo">

                    <img :key="logoUrl"
                         :src="logoUrl"
                         alt=""
                         class="admin-brand__logo"
                         @error="handleLogoError" />

                    <span>CMS</span>

                </template>

                <span v-else>
                    Dit CMS
                </span>

            </NuxtLink>

            <!-- NAVIGATION -->
            <nav v-if="loggedIn"
                 class="admin-navigation"
                 aria-label="Administration">

                <NuxtLink to="/admin">
                    Dashboard
                </NuxtLink>

                <NuxtLink to="/admin/pages">
                    Sider
                </NuxtLink>

                <AtomsBaseButton variant="secondary"
                                 @click="handleLogout">

                    Log ud

                </AtomsBaseButton>

            </nav>

        </header>

        <!-- INDHOLD -->
        <main class="admin-content">

            <slot />

        </main>

    </div>
</template>

<style>
    /* Logo og CMS-navn */

    .admin-layout .admin-brand {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
        flex-shrink: 0;
        white-space: nowrap;
    }

    .admin-layout .admin-brand__logo {
        display: block;
        width: auto;
        height: auto;
        max-width: 150px;
        max-height: 34px;
        object-fit: contain;
        flex-shrink: 0;
    }

    /* Fælles sidelayout */

    .admin-layout .admin-content > :is( .dashboard, .pages-dashboard, .edit-page ) {
        width: 100%;
        max-width: 1440px;
        margin-inline: auto;
        padding-top: 18px;
        padding-right: 0;
        padding-left: 0;
    }

    /* Topmenu på mobil */

    @media (max-width: 720px) {

        .admin-layout .admin-brand {
            gap: 5px;
        }

        .admin-layout .admin-brand__logo {
            max-width: 76px;
            max-height: 28px;
        }
    }

    /* Sidelayout på mobil */

    @media (max-width: 600px) {

        .admin-layout .admin-content > :is( .dashboard, .pages-dashboard, .edit-page ) {
            padding-top: 8px;
        }
    }

    /* Smalle mobilskærme */

    @media (max-width: 360px) {

        .admin-layout .admin-brand {
            gap: 4px;
        }

        .admin-layout .admin-brand__logo {
            max-width: 60px;
            max-height: 24px;
        }
    }
</style>