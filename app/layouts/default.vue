
<script setup>
    import { computed } from 'vue'
    import * as simpleIcons from 'simple-icons'
    import SiteNavigation from '~/components/shared/SiteNavigation.vue'
    import { store } from '~/data/store.js'

    // Navigation fra CMS'et.
    const { data: navigation } = await useFetch(
        '/api/navigation',
        { default: () => [] }
    )

    // Globale hjemmesideindstillinger og virksomhedsdata.
    const { data: siteSettings } = await useFetch(
        '/api/site-settings',
        {
            default: () => ({
                siteName: 'HUSET',
                logoUrl: '',
                faviconUrl: '',
                footerAddress: '',
                standardContact: {},
                socialProfiles: [],
                footer: {
                    showAddress: true,
                    showPhone: false,
                    showEmail: false,
                    showSocialLinks: false
                },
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

    // Forsiden vises altid i navigationen.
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

    // Samme placering bruges af logo og navigation.
    const alignment = {
        left: 'flex-start',
        center: 'center',
        right: 'flex-end'
    }

    const headerSpacing = {
        compact: 8,
        normal: 16,
        spacious: 32
    }

    const footerSpacing = {
        compact: 16,
        normal: 32,
        spacious: 48
    }

    // Logoets størrelser.
    const logoSizes = {
        small: {
            width: 140,
            height: 36
        },
        normal: {
            width: 220,
            height: 52
        },
        large: {
            width: 320,
            height: 90
        }
    }

    const iconSizes = {
        small: 32,
        normal: 40,
        large: 48
    }

    const headerDesign = computed(() =>
        siteSettings.value?.headerStyle ?? {}
    )

    const footerDesign = computed(() =>
        siteSettings.value?.footerStyle ?? {}
    )

    // Globale CSS-variabler styres fra CMS'et.
    const siteStyles = computed(() => {
        const colors = siteSettings.value?.colors ?? {}
        const header = headerDesign.value
        const footer = footerDesign.value

        const iconSize =
            iconSizes[footer.iconSize] ?? 40

        const logoSize =
            logoSizes[header.logoSize] ?? logoSizes.normal

        return {
            '--site-primary':
                colors.primary ?? '#242321',

            '--site-background':
                colors.background ?? '#FFFFFF',

            '--site-text':
                colors.text ?? '#222222',

            '--site-surface':
                colors.surface ?? '#F6F4EF',

            '--site-font':
                fonts[
                siteSettings.value?.typography?.fontFamily
                ] ?? fonts.system,

            '--header-bg':
                header.backgroundColor ||
                colors.background ||
                '#FFFFFF',

            '--header-align':
                alignment[header.alignment] ?? 'center',

            '--header-spacing':
                `${headerSpacing[header.spacing] ?? 16}px`,

            '--header-logo-width':
                `${logoSize.width}px`,

            '--header-logo-height':
                `${logoSize.height}px`,

            '--footer-bg':
                footer.backgroundColor ||
                colors.surface ||
                '#F6F4EF',

            '--footer-align':
                footer.alignment ?? 'center',

            '--footer-justify':
                alignment[footer.alignment] ?? 'center',

            '--footer-spacing':
                `${footerSpacing[footer.spacing] ?? 32}px`,

            '--footer-icon-size':
                `${iconSize}px`,

            '--footer-icon-glyph':
                `${iconSize / 2}px`
        }
    })

    // Indstillinger for footerens indhold.
    const footer = computed(() => ({
        showAddress: true,
        showPhone: false,
        showEmail: false,
        showSocialLinks: false,
        ...(siteSettings.value?.footer ?? {})
    }))

    const contact = computed(() =>
        siteSettings.value?.standardContact ?? {}
    )

    const phoneHref = computed(() =>
        `tel:${String(
            contact.value.phone ?? ''
        ).replace(/[^+\d]/g, '')}`
    )

    // Sociale medier bruger Simple Icons.
    const iconNames = {
        facebook: 'siFacebook',
        instagram: 'siInstagram',
        tiktok: 'siTiktok',
        linkedin: 'siLinkedin',
        youtube: 'siYoutube',
        pinterest: 'siPinterest',
        x: 'siX',
        'x / twitter': 'siX',
        twitter: 'siX',
        snapchat: 'siSnapchat'
    }

    const socialProfiles = computed(() =>
        (siteSettings.value?.socialProfiles ?? []).map(
            profile => {
                const name = String(
                    profile.platform ||
                    profile.label ||
                    ''
                ).toLowerCase().trim()

                const iconName = iconNames[name]

                const icon = iconName
                    ? simpleIcons[iconName] ?? null
                    : null

                return {
                    ...profile,
                    icon
                }
            }
        )
    )

    // Dynamisk favicon.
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
        <!-- HEADER -->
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
                        {{
                            siteSettings?.siteName ||
                            'HUSET'
                        }}
                    </span>
                </NuxtLink>

                <!-- Dynamisk navigation -->
                <SiteNavigation :menu-items="menuItems" />
            </div>
        </header>

        <!-- INDHOLD -->
        <main class="site-main">
            <slot />
        </main>

        <!-- FOOTER -->
        <footer class="site-footer">
            <p>
                © {{ new Date().getFullYear() }}
                {{
                    siteSettings?.siteName ||
                    store.name
                }}
            </p>

            <!-- Adresse -->
            <p v-if="
                    footer.showAddress &&
                    siteSettings?.footerAddress
                ">
                {{ siteSettings.footerAddress }}
            </p>

            <!-- Telefonnummer -->
            <p v-if="
                    footer.showPhone &&
                    contact.phone
                ">
                <a :href="phoneHref">
                    {{ contact.phone }}
                </a>
            </p>

            <!-- E-mail -->
            <p v-if="
                    footer.showEmail &&
                    contact.email
                ">
                <a :href="`mailto:${contact.email}`">
                    {{ contact.email }}
                </a>
            </p>

            <!-- Sociale medier -->
            <nav v-if="
                    footer.showSocialLinks &&
                    socialProfiles.length
                "
                 class="footer-socials"
                 aria-label="Sociale medier">
                <a v-for="(profile, index) in socialProfiles"
                   :key="`${profile.url}-${index}`"
                   :href="profile.url"
                   :aria-label="profile.label"
                   :title="profile.label"
                   :class="{
                        'footer-social--text': !profile.icon
                    }"
                   target="_blank"
                   rel="noopener noreferrer">
                    <svg v-if="profile.icon"
                         viewBox="0 0 24 24"
                         fill="currentColor"
                         aria-hidden="true">
                        <path :d="profile.icon.path" />
                    </svg>

                    <span v-else>
                        {{ profile.label }}
                    </span>
                </a>
            </nav>
        </footer>
    </div>
</template>

<style scoped>
       /*
    * SCROLLBAR
    *
    * Den tidligere regel:
    *
    * :global(html) {
    *     scrollbar-gutter: stable;
    * }
    *
    * er fjernet.
    *
    * Browseren bestemmer nu selv,
    * om en scrollbar er nødvendig.
    */

       /* HJEMMESIDENS LAYOUT */
       .site-layout {
           display: flex;
           flex-direction: column;
           min-height: 100vh;
           background: var(--site-background);
           color: var(--site-text);
           font-family: var(--site-font);
       }

       /* HEADER */
       .site-header {
           flex-shrink: 0;
           width: 100%;
           background: var(--header-bg);
           border-bottom: 1px solid color-mix( in srgb, var(--site-text) 10%, transparent );
       }

       .header-inner {
           display: flex;
           flex-direction: column;
           align-items: var(--header-align);
           justify-content: center;
           gap: 12px;
           width: 100%;
           min-height: 104px;
           max-width: 1440px;
           margin: 0 auto;
           padding: var(--header-spacing) 24px;
           box-sizing: border-box;
       }

           /* Logo og navigation bruger samme alignment. */
           .header-inner :deep( .site-navigation .nav-list ) {
               justify-content: var(--header-align);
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

       /* Logoets størrelse styres i CMS'et. */
       .site-logo {
           display: block;
           width: auto;
           height: var(--header-logo-height);
           max-width: var(--header-logo-width);
           object-fit: contain;
       }

       /* INDHOLD */
       .site-main {
           flex: 1;
           width: 100%;
           min-width: 0;
       }

       /* FOOTER */
       .site-footer {
           padding: var(--footer-spacing) 24px;
           background: var(--footer-bg);
           text-align: var(--footer-align);
       }

           .site-footer p {
               margin: 6px 0;
           }

           .site-footer a {
               color: inherit;
               text-underline-offset: 3px;
           }

       /* SOCIALE MEDIER */
       .footer-socials {
           display: flex;
           justify-content: var(--footer-justify);
           align-items: center;
           flex-wrap: wrap;
           gap: 12px;
           margin-top: 16px;
       }

           .footer-socials a {
               display: inline-flex;
               justify-content: center;
               align-items: center;
               width: var(--footer-icon-size);
               height: var(--footer-icon-size);
               border: 1px solid color-mix( in srgb, var(--site-text) 18%, transparent );
               border-radius: 50%;
               color: var(--site-text);
               text-decoration: none;
               transition: background .15s, transform .15s;
           }

               .footer-socials a:hover {
                   background: color-mix( in srgb, var(--site-text) 8%, transparent );
                   transform: translateY(-2px);
               }

               .footer-socials a:focus-visible {
                   outline: 2px solid var(--site-primary);
                   outline-offset: 3px;
               }

           .footer-socials svg {
               display: block;
               width: var(--footer-icon-glyph);
               height: var(--footer-icon-glyph);
           }

           .footer-socials a.footer-social--text {
               width: auto;
               min-width: var(--footer-icon-size);
               padding: 0 12px;
               border-radius: 20px;
               font-size: 13px;
           }

       /* Knapper arver hjemmesidens skrifttype. */
       .site-layout :deep( button:not(.unskinned) ) {
           font-family: inherit;
       }

       /* MOBIL */
       @media (max-width: 600px) {
           .header-inner {
               padding-left: 16px;
               padding-right: 16px;
               min-height: 96px;
           }

           .site-brand {
               font-size: 24px;
           }

           .site-logo {
               max-width: min( var(--header-logo-width), calc(100vw - 32px) );
               max-height: min( var(--header-logo-height), 72px );
           }
       }

       /* Tilgængelighed */
       @media (prefers-reduced-motion: reduce) {
           .footer-socials a {
               transition: none;
           }
       }
</style>
