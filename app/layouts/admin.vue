<script setup>
// Design tokens indlæses én gang for hele administrationen.
import '~/assets/css/tokens.css'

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
        <header class="admin-header">
            <NuxtLink :to="loggedIn ? '/admin' : '/admin/login'" class="admin-brand">
                HUSET CMS
            </NuxtLink>

            <nav v-if="loggedIn" class="admin-navigation" aria-label="Administration">
                <NuxtLink to="/admin">Dashboard</NuxtLink>
                <NuxtLink to="/admin/pages">Sider</NuxtLink>
                <AtomsBaseButton variant="secondary" @click="handleLogout">
                    Log ud
                </AtomsBaseButton>
            </nav>
        </header>

        <main class="admin-content">
            <slot />
        </main>
    </div>
</template>

<style scoped>
.admin-layout {
    min-height: 100vh;
    background: var(--color-light);
}

.admin-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: var(--ui-space-md);
    padding: var(--ui-space-md) var(--ui-space-lg);
    background: var(--color-primary);
    color: #fff;
}

.admin-brand {
    color: inherit;
    text-decoration: none;
    font-weight: 700;
}

.admin-navigation {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: var(--ui-space-md);
}

.admin-navigation a {
    color: inherit;
    text-decoration: none;
}

.admin-navigation a.router-link-active {
    text-decoration: underline;
}

.admin-content {
    padding: var(--ui-space-lg);
}

@media (max-width: 600px) {
    .admin-header, .admin-content {
        padding: var(--ui-space-md);
    }
}
</style>
