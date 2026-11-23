
<script setup>const { loggedIn, clear } = useUserSession()

async function handleLogout() {
  try {
    // Afslutter sessionen på serveren
    await $fetch('/api/auth/logout', {
      method: 'POST'
    })

    // Opdaterer sessionens tilstand i Vue
    await clear()

    // Sender brugeren tilbage til login
    await navigateTo('/admin/login')
  } catch (error) {
    console.error('Logout mislykkedes:', error)
  }
}</script>

<template>
    <div class="admin-layout">
        <header class="admin-header">
            <strong>HUSET CMS</strong>

            <!-- Vises kun, når brugeren er logget ind -->
            <button v-if="loggedIn" @click="handleLogout">
                Log ud
            </button>
        </header>

        <main class="admin-content">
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
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: var(--spacing-medium);
        background-color: var(--color-primary);
        color: white;
    }

        .admin-header button {
            padding: var(--spacing-small) var(--spacing-medium);
            background: white;
            color: var(--color-primary);
            border: none;
            cursor: pointer;
        }

    .admin-content {
        padding: var(--spacing-large);
    }
</style>
