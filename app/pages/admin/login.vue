

<script setup>
    import { ref } from 'vue'

    // Bruger administrationens layout
    definePageMeta({
        layout: 'admin'
    })

    // Formularens værdier
    const email = ref('')
    const password = ref('')

    // Status for login
    const errorMessage = ref('')
    const isLoading = ref(false)
    // Besked ved korrekt login
    const successMessage = ref('')

    async function handleLogin() {
        errorMessage.value = ''
        successMessage.value = ''
        isLoading.value = true

        try {
            // Sender loginoplysningerne til vores API
            const response = await $fetch('/api/auth/login', {
                method: 'POST',
                body: {
                    email: email.value,
                    password: password.value
                }
            })

            if (response.success) {
                successMessage.value = 'Loginoplysningerne er korrekte!'
            }
        } catch {
            errorMessage.value = 'Forkert e-mail eller adgangskode'
        } finally {
            isLoading.value = false
            password.value = ''
        }
    }
</script>


<template>
    <section class="login-page">
        <h1>Administrator-login</h1>

        <form @submit.prevent="handleLogin">
            <label for="email">E-mail</label>
            <input id="email"
                   v-model="email"
                   type="email"
                   autocomplete="username"
                   required />

            <label for="password">Adgangskode</label>
            <input id="password"
                   v-model="password"
                   type="password"
                   autocomplete="current-password"
                   required />

            <!-- Viser fejl ved ugyldigt login -->
            <p v-if="errorMessage" class="error-message" role="alert">
                {{ errorMessage }}
            </p>

            <!-- Viser besked ved korrekt login -->
            <p v-if="successMessage" role="status">
                {{ successMessage }}
            </p>

            <button type="submit" :disabled="isLoading">
                {{ isLoading ? 'Logger ind...' : 'Log ind' }}
            </button>

        </form>
    </section>
</template>

<style scoped>
    .login-page {
        max-width: 400px;
        margin: 60px auto;
        padding: var(--spacing-large);
    }

    form {
        display: flex;
        flex-direction: column;
        gap: var(--spacing-medium);
    }

    input, button {
        padding: 12px;
        font: inherit;
    }

    button {
        background: var(--color-primary);
        color: white;
        border: none;
        cursor: pointer;
    }
</style>
