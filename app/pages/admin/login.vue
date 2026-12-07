
<script setup>
    import { ref, computed, watch } from 'vue'

    definePageMeta({
        layout: 'admin'
    })

    const email = ref('')
    const password = ref('')
    const errorMessage = ref('')
    const isLoading = ref(false)

    const attempted = ref(false)

    const touched = ref({
        email: false,
        password: false
    })

    const { fetch: refreshSession } = useUserSession()

    // Validerer e-mail løbende.
    const emailError = computed(() => {
        if (
            !attempted.value &&
            !touched.value.email &&
            !email.value
        ) {
            return ''
        }

        if (!email.value.trim()) {
            return 'Skriv din e-mailadresse.'
        }

        if (
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
                email.value.trim()
            )
        ) {
            return 'Skriv en gyldig e-mailadresse.'
        }

        return ''
    })

    // Validerer adgangskoden.
    const passwordError = computed(() => {
        if (
            !attempted.value &&
            !touched.value.password &&
            !password.value
        ) {
            return ''
        }

        return password.value
            ? ''
            : 'Skriv din adgangskode.'
    })

    // Fjerner serverfejl, når brugeren retter noget.
    watch([email, password], () => {
        errorMessage.value = ''
    })

    async function handleLogin() {
        if (isLoading.value) return

        attempted.value = true
        errorMessage.value = ''

        // Stop før API-kaldet ved ugyldige felter.
        if (emailError.value || passwordError.value) {
            errorMessage.value =
                'Ret de markerede felter, før du logger ind.'
            return
        }

        isLoading.value = true

        try {
            const response = await $fetch('/api/auth/login', {
                method: 'POST',
                body: {
                    email: email.value.trim(),
                    password: password.value
                }
            })

            if (!response?.success) {
                errorMessage.value =
                    'Login kunne ikke bekræftes. Prøv igen.'
                return
            }

            // Opdaterer nuxt-auth-utils sessionen.
            await refreshSession()

            // Gå til administrationen.
            await navigateTo('/admin')

        } catch (error) {
            const status =
                error?.statusCode ??
                error?.response?.status

            if (status === 429) {
                errorMessage.value =
                    'For mange loginforsøg. Prøv igen senere.'
            } else if (status === 401) {
                errorMessage.value =
                    'Forkert e-mail eller adgangskode.'
            } else if (status === 403) {
                errorMessage.value =
                    'Du har ikke adgang til administrationen.'
            } else {
                errorMessage.value =
                    'Login mislykkedes. Kontrollér forbindelsen og prøv igen.'
            }
        } finally {
            isLoading.value = false
            password.value = ''
        }
    }
</script>

<template>
    <section class="login-page">

        <MoleculesAdminCard class="login-panel"
                            aria-labelledby="login-title">

            <!-- OVERSKRIFT -->
            <template #header>

                <div class="login-header">

                    <h1 id="login-title">
                        Login
                    </h1>
                </div>

            </template>

            <!-- LOGINFORMULAR -->
            <form class="login-form"
                  novalidate
                  @submit.prevent="handleLogin">

                <MoleculesFormField id="login-email"
                                    label="E-mail"
                                    :error="emailError"
                                    required
                                    v-slot="{ id, describedBy, invalid }">

                    <AtomsBaseInput :id="id"
                                    v-model="email"
                                    type="email"
                                    autocomplete="username"
                                    :invalid="invalid"
                                    :aria-describedby="describedBy"
                                    @blur="touched.email = true"
                                    required />

                </MoleculesFormField>

                <MoleculesFormField id="login-password"
                                    label="Adgangskode"
                                    :error="passwordError"
                                    required
                                    v-slot="{ id, describedBy, invalid }">

                    <AtomsBaseInput :id="id"
                                    v-model="password"
                                    type="password"
                                    autocomplete="current-password"
                                    :invalid="invalid"
                                    :aria-describedby="describedBy"
                                    @blur="touched.password = true"
                                    required />

                </MoleculesFormField>

                <!-- FEJLBESKED -->
                <MoleculesAlertMessage v-if="errorMessage"
                                       variant="error">

                    {{ errorMessage }}

                </MoleculesAlertMessage>

                <!-- LOGIN -->
                <AtomsBaseButton class="login-button"
                                 type="submit"
                                 variant="primary"
                                 :disabled="isLoading">

                    {{
                        isLoading
                            ? 'Logger ind...'
                            : 'Log ind'
                    }}

                </AtomsBaseButton>

            </form>

        </MoleculesAdminCard>

    </section>
</template>

<style scoped>
    .login-page {
        display: flex;
        justify-content: center;
        padding: 60px 20px;
    }

    .login-panel {
        width: 100%;
        max-width: 420px;
        box-sizing: border-box;
    }

        .login-panel > :deep(.admin-card__header) {
            padding: 32px 32px 0;
        }

        .login-panel > :deep(.admin-card__body) {
            padding: 28px 32px 32px;
        }

    .login-header h1 {
        margin: 0 0 12px;
        font-size: 26px;
        font-weight: 850;
        line-height: 1.2;
        letter-spacing: -.03em;
    }

    .login-header p {
        margin: 0;
        color: var(--huset-muted, #72706a);
        font-size: 14px;
        line-height: 1.5;
    }

    .login-form {
        display: flex;
        flex-direction: column;
        gap: 20px;
    }

    .login-button {
        width: 100%;
        min-height: 46px;
    }

    /* Mobilvisning */

    @media (max-width: 600px) {
        .login-page {
            padding: 24px 12px;
        }

        .login-panel > :deep(.admin-card__header) {
            padding: 24px 24px 0;
        }

        .login-panel > :deep(.admin-card__body) {
            padding: 24px;
        }

        .login-header h1 {
            font-size: 24px;
        }
    }
</style>
