
<script setup>
    // Midlertidige menupunkter til test
    const menuItems = [
        { label: 'Forside', path: '/' },
        { label: 'Om os', path: '/om-os' },
        { label: 'Kontakt', path: '/kontakt' }
    ]
</script>

<template>
    <div class="site-layout">
        <header>
            <h1>HUSET</h1>

            <!-- Sender menupunkterne videre som props -->
            <SiteNavigation :menu-items="menuItems" />
        </header>

        <main>
            <slot />
        </main>

        <footer>
            <p>© HUSET Men & Women</p>
        </footer>
    </div>
</template>

<style scoped>
    .site-layout {
        min-height: 100vh;
        display: flex;
        flex-direction: column;
    }

    header, footer {
        padding: 24px;
        text-align: center;
    }

    main {
        flex: 1;
    }
</style>
