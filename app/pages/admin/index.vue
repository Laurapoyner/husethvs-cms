<script setup>
definePageMeta({
    layout: 'admin',
    middleware: 'admin'
})
</script>

<template>
    <section class="dashboard">
        <header class="dashboard-header">
            <h1>Dashboard</h1>
            <p>Velkommen til HUSET CMS.</p>
        </header>

        <div class="dashboard-card">
            <h2>Sider og indhold</h2>
            <p>Opret en ny side, eller fortsæt med at redigere en eksisterende.</p>

            <div class="dashboard-actions">
                <NuxtLink to="/admin/pages" class="dashboard-link dashboard-link--primary">
                    Administrer sider
                </NuxtLink>
                <NuxtLink to="/admin/pages/create" class="dashboard-link dashboard-link--secondary">
                    + Opret ny side
                </NuxtLink>
            </div>
        </div>

        <div class="dashboard-card">
            <h2>Kommende funktioner</h2>
            <p>Billedupload, SEO og publicering bliver tilføjet i de næste trin.</p>
        </div>
    </section>
</template>

<style scoped>
.dashboard {
    max-width: 1000px;
    margin: 0 auto;
}

.dashboard-header {
    margin-bottom: var(--ui-space-lg);
}

.dashboard-header p, .dashboard-card p {
    color: var(--ui-muted);
}

.dashboard-card {
    margin-top: var(--ui-space-md);
    padding: var(--ui-space-lg);
    background: var(--ui-surface);
    border: 1px solid var(--ui-border);
    border-radius: var(--ui-radius-md);
}

.dashboard-actions {
    display: flex;
    gap: var(--ui-space-sm);
    flex-wrap: wrap;
}

.dashboard-link {
    display: inline-flex;
    align-items: center;
    padding: 12px 18px;
    border-radius: var(--ui-radius-sm);
    text-decoration: none;
    font-weight: 500;
}

.dashboard-link--primary {
    color: #fff;
    background: var(--color-primary);
}

.dashboard-link--secondary {
    color: var(--ui-text);
    border: 1px solid var(--ui-border);
}

.dashboard-link:hover {
    opacity: 0.85;
}
</style>
