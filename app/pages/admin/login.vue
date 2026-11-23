<script setup>
import { ref } from 'vue'
import '~/assets/css/tokens.css'

definePageMeta({ layout: 'admin' })
const email = ref('')
const password = ref('')
const errorMessage = ref('')
const successMessage = ref('')
const isLoading = ref(false)

// Beholder det eksisterende login-API og fejlhåndtering.
async function handleLogin() {
    if (isLoading.value) return
    errorMessage.value = ''
    successMessage.value = ''
    isLoading.value = true
    try {
        const response = await $fetch('/api/auth/login', {
            method: 'POST',
            body: { email: email.value, password: password.value }
        })
        if (response.success) {
            successMessage.value = 'Loginoplysningerne er korrekte!'
        }
    } catch (error) {
        const status = error.statusCode ?? error.response?.status
        if (status === 429) {
            errorMessage.value = 'For mange loginforsøg. Prøv igen om 15 minutter.'
        } else if (status === 401) {
            errorMessage.value = 'Forkert e-mail eller adgangskode.'
        } else {
            errorMessage.value = 'Der opstod en serverfejl ved login.'
        }
    } finally {
        isLoading.value = false
        password.value = ''
    }
}
</script>

<template>
    <section class="login-page">
        <div class="login-card">
            <header class="login-header">
                <h1>Administrator-login</h1>
                <p>Log ind for at administrere HUSETs hjemmeside.</p>
            </header>
            <form class="login-form" @submit.prevent="handleLogin">
                <MoleculesFormField
                    id="login-email"
                    label="E-mail"
                    required
                    v-slot="{ id, describedBy }"
                >
                    <AtomsBaseInput
                        :id="id" v-model="email" type="email"
                        autocomplete="username"
                        :aria-describedby="describedBy"
                        required
                    />
                </MoleculesFormField>
                <MoleculesFormField
                    id="login-password"
                    label="Adgangskode"
                    required
                    v-slot="{ id, describedBy }"
                >
                    <AtomsBaseInput
                        :id="id" v-model="password" type="password"
                        autocomplete="current-password"
                        :aria-describedby="describedBy"
                        required
                    />
                </MoleculesFormField>
                <MoleculesAlertMessage v-if="errorMessage" variant="error">
                    {{ errorMessage }}
                </MoleculesAlertMessage>
                <MoleculesAlertMessage v-if="successMessage" variant="success">
                    {{ successMessage }}
                </MoleculesAlertMessage>
                <AtomsBaseButton
                    class="login-button" type="submit" variant="primary"
                    :disabled="isLoading"
                >
                    {{ isLoading ? 'Logger ind...' : 'Log ind' }}
                </AtomsBaseButton>
            </form>
        </div>
    </section>
</template>

<style scoped>
/* Kun login-sidens eget layout ligger her. */
.login-page { display: flex; justify-content: center; padding: 60px 20px; }
.login-card {
    width: 100%; max-width: 420px; padding: 32px;
    background: var(--ui-surface, white);
    border: 1px solid var(--ui-border, #ddd);
    border-radius: var(--ui-radius-lg, 12px);
    box-sizing: border-box;
}
.login-header { margin-bottom: 28px; }
.login-header h1 { margin: 0 0 12px; }
.login-header p { margin: 0; color: var(--ui-muted, #666); }
.login-form { display: flex; flex-direction: column; gap: 20px; }
.login-button { width: 100%; }
@media (max-width: 600px) {
    .login-page { padding: 24px 12px; }
    .login-card { padding: 24px; }
}
</style>
