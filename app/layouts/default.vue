
<template>
    <div class="site-layout">
        <header>
            <h1>HUSET</h1>
            <SiteNavigation />
        </header>

        <main>
            <!-- Her vises indholdet fra den aktuelle side -->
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
