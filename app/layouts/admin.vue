
<template>
    <div class="admin-layout">
        <header class="admin-header">
            <strong>HUSET CMS</strong>
        </header>

        <main class="admin-content">
            <!-- Her vises administrationssiderne -->
            <slot />
        </main>
    </div>
</template>

<style scoped>
    .admin-layout {
        min-height: 100vh;
        background-color: var(--color-light);
    }

    .admin-header {
        padding: var(--spacing-medium);
        background-color: var(--color-primary);
        color: white;
    }

    .admin-content {
        padding: var(--spacing-large);
    }
</style>
