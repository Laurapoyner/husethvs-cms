
<script setup>
    import { computed } from 'vue'
    import SiteNavigation from '~/components/shared/SiteNavigation.vue'
    import { store } from '~/data/store.js'

    // Dynamisk navigation fra CMS'et.
    const { data: navigation } = await useFetch(
        '/api/navigation',
        { default: () => [] }
    )

    // Globale hjemmesideindstillinger.
    const { data: siteSettings } = await useFetch(
        '/api/site-settings',
        {
            default: () => ({
                siteName: 'HUSET',
                footerAddress: '',
                logoUrl: '',
                faviconUrl: '',
                colors: {
                    primary: '#242321',
                    background: '#FFFFFF',
                    text: '#222222',
                    surface: '#F6F4EF'
                },
                typography: {
                    fontFamily: 'system'
                }
            })
        }
    )

    // Forsiden er altid i navigationen.
    const menuItems = computed(() => [
        { label: 'Forside', path: '/' },

        ...(navigation.value ?? []).filter(
            item =>
                item.path !== '/' &&
                item.path !== '/forside'
        )
    ])

    const fonts = {
        system: 'Arial, Helvetica, sans-serif',
        modern: 'Inter, Arial, sans-serif',
        classic: 'Georgia, Times New Roman, serif'
    }

    // Hjemmesidens globale designvariabler.
    const siteStyles = computed(() => ({
        '--site-primary':
            siteSettings.value?.colors?.primary ?? '#242321',

        '--site-background':
            siteSettings.value?.colors?.background ?? '#FFFFFF',

        '--site-text':
            siteSettings.value?.colors?.text ?? '#222222',

        '--site-surface':
            siteSettings.value?.colors?.surface ?? '#F6F4EF',

        '--site-font':
            fonts[siteSettings.value?.typography?.fontFamily] ??
            fonts.system
    }))

    // Browserikonet følger de globale indstillinger.
    useHead(() => ({
        link: [
            {
                rel: 'icon',
                href:
                    siteSettings.value?.faviconUrl ||
                    '/favicon.ico',

                type: siteSettings.value?.faviconUrl
                    ? 'image/webp'
                    : 'image/x-icon'
            }
        ]
    }))
</script>

<template>
    <div class="site-layout"
         :style="siteStyles">
        <header class="site-header">
            <div class="header-inner">
                <!-- Logo eller tekst som fallback -->
                <NuxtLink to="/"
                          class="site-brand"
                          aria-label="Gå til forsiden">
                    <img v-if="siteSettings?.logoUrl"
                         :src="siteSettings.logoUrl"
                         :alt="siteSettings.siteName"
                         class="site-logo" />

                    <span v-else>
                        {{ siteSettings?.siteName || 'HUSET' }}
                    </span>
                </NuxtLink>

                <!-- Samme navigation på alle sider -->
                <SiteNavigation :menu-items="menuItems" />
            </div>
        </header>

        <main class="site-main">
            <slot />
        </main>

        <footer class="site-footer">
            <p>
                © {{ new Date().getFullYear() }}
                {{ siteSettings?.siteName || store.name }}
            </p>

            <!-- Adressen hentes nu fra MongoDB -->
            <p v-if="siteSettings?.footerAddress">
                {{ siteSettings.footerAddress }}
            </p>
        </footer>
    </div>
</template>

<style scoped>
    /* Reserver plads til scrollbar på lange og korte sider. */
    :global(html) {
        scrollbar-gutter: stable;
    }

    .site-layout {
        display: flex;
        flex-direction: column;
        min-height: 100vh;
        background: var(--site-background);
        color: var(--site-text);
        font-family: var(--site-font);
    }

    .site-header {
        flex-shrink: 0;
        width: 100%;
        background: var(--site-background);
        border-bottom: 1px solid color-mix( in srgb, var(--site-text) 10%, transparent );
    }

    .header-inner {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 12px;
        width: 100%;
        min-height: 104px;
        max-width: 1440px;
        margin: 0 auto;
        padding: 16px 24px;
        box-sizing: border-box;
    }

    .site-brand {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-height: 40px;
        max-width: 100%;
        color: var(--site-text);
        text-decoration: none;
        font-size: 28px;
        font-weight: 700;
        line-height: 1.1;
    }

    .site-logo {
        display: block;
        width: auto;
        max-width: 220px;
        max-height: 52px;
        object-fit: contain;
    }

    .site-main {
        flex: 1;
        width: 100%;
        min-width: 0;
    }

    .site-footer {
        padding: 32px 24px;
        background: var(--site-surface);
        text-align: center;
    }

        .site-footer p {
            margin: 6px 0;
        }

    /* Fælles standardfarver til knapper på hjemmesiden. */
    .site-layout :deep(button:not(.unskinned)) {
        font-family: inherit;
    }

    @media (max-width: 600px) {
        .header-inner {
            padding: 16px;
            min-height: 96px;
        }

        .site-brand {
            font-size: 24px;
        }

        .site-logo {
            max-width: 170px;
            max-height: 48px;
        }
    }
</style>
