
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

        <!-- SIDER -->
        <div class="dashboard-card">
            <h2>Sider og indhold</h2>
            <p>
                Opret en ny side, eller fortsæt med at redigere
                en eksisterende.
            </p>

            <div class="dashboard-actions">
                <NuxtLink to="/admin/pages"
                          class="dashboard-link dashboard-link--primary">
                    Administrer sider
                </NuxtLink>

                <NuxtLink to="/admin/pages/create"
                          class="dashboard-link dashboard-link--secondary">
                    + Opret ny side
                </NuxtLink>
            </div>
        </div>

        <!-- MEDIEBIBLIOTEK -->
        <div class="dashboard-card">
            <h2>Mediebibliotek</h2>
            <p>
                Upload billeder, rediger ALT-tekster og se,
                hvor der mangler billedbeskrivelser.
            </p>

            <div class="dashboard-actions">
                <NuxtLink to="/admin/images"
                          class="dashboard-link dashboard-link--secondary">
                    Åbn mediebibliotek
                </NuxtLink>
            </div>
        </div>

        <!-- HJEMMESIDEINDSTILLINGER -->
        <div class="dashboard-card">
            <h2>Hjemmesideindstillinger</h2>
            <p>
                Administrer logo, favicon, farver og typografi.
            </p>

            <div class="dashboard-actions">
                <NuxtLink to="/admin/settings"
                          class="dashboard-link dashboard-link--secondary">
                    Rediger indstillinger
                </NuxtLink>
            </div>
        </div>

        <!-- VIRKSOMHEDSDATA -->
        <div class="dashboard-card">
            <h2>Virksomhedsdata og SEO</h2>
            <p>
                Administrer virksomhedens oplysninger og
                strukturerede data til søgemaskiner.
            </p>

            <div class="dashboard-actions">
                <NuxtLink to="/admin/structured-data"
                          class="dashboard-link dashboard-link--secondary">
                    Rediger virksomhedsdata
                </NuxtLink>
            </div>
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

        .dashboard-header p,
        .dashboard-card p {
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
