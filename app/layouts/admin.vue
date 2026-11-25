<script setup>
// Globale tokens fra projektet + HUSET admin-tema.
import '~/assets/css/tokens.css'
import '~/assets/css/admin-theme.css'

const { loggedIn, clear } = useUserSession()

async function handleLogout() {
    try {
        await $fetch('/api/auth/logout', { method: 'POST' })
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
                <span class="admin-brand__accent">HUSET</span> CMS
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
