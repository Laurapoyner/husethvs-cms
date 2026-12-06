
<script setup>
    // Eksisterende design og farver
    import '~/assets/css/tokens.css'
    import '~/assets/css/admin-theme.css'
    import '~/assets/css/admin-mobile.css'


    // Eksisterende administratorsession
    const { loggedIn, clear } = useUserSession()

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
</script>

<template>
    <div class="admin-layout">

        <!-- TOPMENU -->
        <header class="admin-header">

            <NuxtLink :to="loggedIn ? '/admin' : '/admin/login'"
                      class="admin-brand">
                <span class="admin-brand__accent">
                    HUSET
                </span>
                CMS
            </NuxtLink>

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
       /*
    * Fælles layout for administrationssiderne.
    * Samme bredde, venstrekant og topafstand.
    */
       .admin-layout .admin-content > :is( .dashboard, .pages-dashboard, .edit-page ) {
           width: 100%;
           max-width: 1440px;
           margin-inline: auto;
           padding-top: 18px;
           padding-right: 0;
           padding-left: 0;
       }

       /*
    * DASHBOARD
    *
    * Overstyrer dashboardets scoped CSS.
    *
    * Den gamle min-height og align-items: center
    * skubbede overskriften ned.
    *
    * Derfor bruger vi en mere specifik selector.
    */
       .admin-layout .admin-content > .dashboard .dashboard-intro {
           display: block;
           min-height: 0;
           height: auto;
           margin-top: 0;
           margin-bottom: 26px;
           padding: 0;
       }

           /*
    * Fjern blomsterdekorationen.
    */
           .admin-layout .admin-content > .dashboard .dashboard-intro .leaf {
               display: none;
           }

           /*
    * Ens typografi for sidernes hovedoverskrifter.
    */
           .admin-layout .admin-content > .dashboard .dashboard-intro h1,
           .admin-layout .admin-content > .pages-dashboard .page-intro h1,
           .admin-layout .admin-content > .edit-page .page-header h1 {
               margin: 0 0 9px;
               font-size: clamp(30px, 3.4vw, 44px);
               line-height: 1.15;
               font-weight: 850;
               letter-spacing: -0.04em;
           }

           /*
    * Ens beskrivelsestekster.
    */
           .admin-layout .admin-content > .dashboard .dashboard-intro p,
           .admin-layout .admin-content > .pages-dashboard .page-intro p,
           .admin-layout .admin-content > .edit-page .page-header p {
               margin: 0;
               color: var(--huset-muted, #72706a);
               font-size: 15px;
               line-height: 1.55;
           }

       /*
    * Ens afstand under overskriftsområdet.
    */
       .admin-layout .admin-content > .pages-dashboard .page-intro,
       .admin-layout .admin-content > .edit-page .page-header {
           margin-bottom: 26px;
       }

       /* MOBIL */
       @media (max-width: 600px) {
           .admin-layout .admin-content > :is( .dashboard, .pages-dashboard, .edit-page ) {
               padding-top: 8px;
           }

           .admin-layout .admin-content > .dashboard .dashboard-intro,
           .admin-layout .admin-content > .pages-dashboard .page-intro,
           .admin-layout .admin-content > .edit-page .page-header {
               margin-bottom: 20px;
           }

               .admin-layout .admin-content > .dashboard .dashboard-intro h1,
               .admin-layout .admin-content > .pages-dashboard .page-intro h1,
               .admin-layout .admin-content > .edit-page .page-header h1 {
                   font-size: 30px;
               }

               .admin-layout .admin-content > .dashboard .dashboard-intro p,
               .admin-layout .admin-content > .pages-dashboard .page-intro p,
               .admin-layout .admin-content > .edit-page .page-header p {
                   font-size: 13px;
               }
       }
</style>
