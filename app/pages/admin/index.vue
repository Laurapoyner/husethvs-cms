
<script setup>// Bruger administrationens layout
    definePageMeta({
        layout: 'admin',
        middleware: 'admin'
    })
</script>

<template>
    <section class="dashboard">
        <h1>Dashboard</h1>
        <p>Velkommen til HUSET CMS</p>

        <div class="dashboard-content">
            <h2>Administration</h2>
            <p>Her vil du senere kunne administrere:</p>

            <ul>
                <li>Sider og navigation</li>
                <li>Indholdsmoduler</li>
                <li>Billeder og mediebibliotek</li>
                <li>SEO-indstillinger</li>
            </ul>
        </div>
    </section>
</template>

<style scoped>
    .dashboard {
        max-width: 1000px;
        margin: 0 auto;
    }

    .dashboard-content {
        margin-top: var(--spacing-large);
        padding: var(--spacing-large);
        background: white;
    }
</style>
