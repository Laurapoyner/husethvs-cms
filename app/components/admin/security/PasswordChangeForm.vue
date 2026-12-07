
<script setup>
    import { computed, reactive, ref } from 'vue'

    const { clear } = useUserSession()

    const form = reactive({
        current: '',
        next: '',
        confirm: ''
    })

    const showPasswords = ref(false)
    const saving = ref(false)
    const errorMessage = ref('')

    // Kravene bliver grønne, mens man skriver.
    // Den nuværende adgangskode kontrolleres på serveren.
    const passwordRules = computed(() => [
        {
            id: 'min',
            label: 'Mindst 15 tegn',
            passed: Array.from(form.next).length >= 15
        },
        {
            id: 'uppercase',
            label: 'Mindst ét stort bogstav',
            passed: /\p{Lu}/u.test(form.next)
        },
        {
            id: 'special',
            label: 'Mindst ét specialtegn',
            passed: /[\p{P}\p{S}]/u.test(form.next)
        },
        {
            id: 'different',
            label: 'Forskellig fra den nuværende kode',
            passed:
                form.current.length > 0 &&
                form.next.length > 0 &&
                form.next !== form.current
        },
        {
            id: 'match',
            label: 'De to nye adgangskoder er ens',
            passed:
                form.confirm.length > 0 &&
                form.next === form.confirm
        }
    ])

    const passedCount = computed(() =>
        passwordRules.value.filter(
            rule => rule.passed
        ).length
    )

    const newPasswordValid = computed(() =>
        Array.from(form.next).length >= 15 &&
        /\p{Lu}/u.test(form.next) &&
        /[\p{P}\p{S}]/u.test(form.next) &&
        form.next !== form.current &&
        form.current.length > 0
    )

    const confirmationValid = computed(() =>
        form.confirm.length > 0 &&
        form.next === form.confirm
    )

    const canSubmit = computed(() =>
        !saving.value &&
        form.current.length > 0 &&
        passedCount.value === passwordRules.value.length
    )

    function clearFields() {
        if (saving.value) return

        form.current = ''
        form.next = ''
        form.confirm = ''

        showPasswords.value = false
        errorMessage.value = ''
    }

    async function changePassword() {
        if (!canSubmit.value) return

        saving.value = true
        errorMessage.value = ''

        try {
            await $fetch('/api/admin/change-password', {
                method: 'POST',
                body: {
                    currentPassword: form.current,
                    newPassword: form.next
                }
            })

            // Fjern adgangskoderne fra formularen.
            form.current = ''
            form.next = ''
            form.confirm = ''

            // Serveren afslutter administratorsessionen.
            try {
                await clear()
            } catch {
                // Naviger videre til login.
            }

            await navigateTo('/admin/login')
        } catch (error) {
            errorMessage.value =
                error?.data?.statusMessage ||
                'Adgangskoden kunne ikke ændres. Prøv igen.'
        } finally {
            saving.value = false
        }
    }
</script>

<template>
    <MoleculesAdminCard id="password"
                        class="password-card"
                        aria-labelledby="password-title">

        <!-- OVERSKRIFT -->
        <template #header>

            <div class="password-header">

                <div class="password-symbol"
                     aria-hidden="true">

                    <svg viewBox="0 0 24 24"
                         fill="none"
                         stroke="currentColor"
                         stroke-width="1.8">

                        <rect x="5"
                              y="10"
                              width="14"
                              height="11"
                              rx="2" />

                        <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" />

                    </svg>

                </div>

                <div>

                    <h2 id="password-title">
                        Skift adgangskode
                    </h2>

                    <p>
                        Bekræft din nuværende kode og vælg en ny.
                        Du bliver logget ud efter ændringen.
                    </p>

                </div>

            </div>

        </template>

        <form class="password-form"
              @submit.prevent="changePassword">

            <!-- VIS OG SKJUL ADGANGSKODER -->
            <div class="form-topline">

                <span>Adgangskodeoplysninger</span>

                <button type="button"
                        class="visibility-button"
                        :aria-pressed="showPasswords"
                        @click="showPasswords = !showPasswords">

                    {{
                        showPasswords
                            ? 'Skjul adgangskoder'
                            : 'Vis adgangskoder'
                    }}

                </button>

            </div>

            <!-- NUVÆRENDE ADGANGSKODE -->
            <MoleculesFormField id="old-password"
                                label="Nuværende adgangskode"
                                hint="Den nuværende kode kontrolleres først, når du gemmer."
                                required
                                v-slot="{ id, describedBy }">

                <AtomsBaseInput :id="id"
                                v-model="form.current"
                                :type="showPasswords ? 'text' : 'password'"
                                :aria-describedby="describedBy"
                                autocomplete="current-password"
                                placeholder="Indtast din nuværende kode"
                                required />

            </MoleculesFormField>

            <!-- NY ADGANGSKODE -->
            <MoleculesFormField id="new-password"
                                label="Ny adgangskode"
                                required>

                <AtomsBaseInput id="new-password"
                                v-model="form.next"
                                :type="showPasswords ? 'text' : 'password'"
                                :class="{
                        'input-valid': newPasswordValid
                    }"
                                :aria-invalid="
                                form.next.length>
                    0 &&
                    !newPasswordValid
                    "
                    autocomplete="new-password"
                    placeholder="Vælg en ny adgangskode"
                    aria-describedby="password-requirements"
                    required
                    />

            </MoleculesFormField>

            <!-- GENTAG ADGANGSKODE -->
            <MoleculesFormField id="confirm-password"
                                label="Gentag ny adgangskode"
                                required>

                <AtomsBaseInput id="confirm-password"
                                v-model="form.confirm"
                                :type="showPasswords ? 'text' : 'password'"
                                :class="{
                        'input-valid': confirmationValid
                    }"
                                :aria-invalid="
                                form.confirm.length>
                    0 &&
                    !confirmationValid
                    "
                    autocomplete="new-password"
                    placeholder="Gentag den nye kode"
                    required
                    />

            </MoleculesFormField>

            <!-- KRAV MED LIVE-VALIDERING -->
            <div id="password-requirements"
                 class="requirements">

                <div class="requirements-top">

                    <h3>Krav til ny adgangskode</h3>

                    <span :class="{
                        'all-passed':
                            passedCount === passwordRules.length
                    }">

                        {{ passedCount }} af
                        {{ passwordRules.length }} opfyldt

                    </span>

                </div>

                <!-- Fremdrift for adgangskodekrav -->
                <AtomsProgressBar class="requirements-progress"
                                  :value="passedCount"
                                  :max="passwordRules.length"
                                  label="Opfyldte adgangskodekrav"
                                  variant="success"
                                  height="6px" />

                <ul class="requirements-list">

                    <li v-for="rule in passwordRules"
                        :key="rule.id"
                        :class="{
                            'rule-passed': rule.passed
                        }">

                        <span class="rule-icon"
                              aria-hidden="true">

                            {{ rule.passed ? '✓' : '○' }}

                        </span>

                        {{ rule.label }}

                        <span class="sr-only">
                            {{ rule.passed ? 'Opfyldt' : 'Ikke opfyldt' }}
                        </span>

                    </li>

                </ul>

            </div>

            <!-- FEJLBESKED -->
            <MoleculesAlertMessage v-if="errorMessage"
                                   variant="error">

                {{ errorMessage }}

            </MoleculesAlertMessage>

            <!-- FORMULARHANDLINGER -->
            <div class="form-actions">

                <AtomsBaseButton type="submit"
                                 variant="primary"
                                 :disabled="!canSubmit">

                    {{
                        saving
                            ? 'Gemmer…'
                            : 'Skift adgangskode'
                    }}

                </AtomsBaseButton>

                <AtomsBaseButton type="button"
                                 variant="secondary"
                                 :disabled="saving"
                                 @click="clearFields">

                    Ryd felter

                </AtomsBaseButton>

            </div>

        </form>

    </MoleculesAdminCard>
</template>

<style scoped>
    .password-card {
        margin-top: 24px;
        border-color: #e8dfd8;
        scroll-margin-top: 100px;
    }

    /* Overskrift */

    .password-header {
        display: flex;
        align-items: flex-start;
        gap: 16px;
    }

    .password-symbol {
        display: grid;
        place-items: center;
        flex-shrink: 0;
        width: 52px;
        height: 52px;
        border-radius: 15px;
        background: #f9eaf1;
        color: #983f68;
    }

        .password-symbol svg {
            width: 27px;
            height: 27px;
        }

    .password-header h2 {
        margin: 2px 0 7px;
        font-size: 21px;
    }

    .password-header p {
        margin: 0;
        color: var(--huset-muted, #72706a);
        font-size: 13px;
        line-height: 1.5;
    }

    /* Formular */

    .password-form {
        display: grid;
        gap: 18px;
        max-width: 620px;
    }

    .form-topline {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        padding-bottom: 12px;
        border-bottom: 1px solid #eee6df;
        font-size: 13px;
        font-weight: 800;
    }

    .visibility-button {
        border: 0;
        padding: 6px;
        background: transparent;
        color: #775743;
        font: inherit;
        font-size: 12px;
        font-weight: 750;
        text-decoration: underline;
        text-underline-offset: 3px;
        cursor: pointer;
    }

        .visibility-button:focus-visible {
            outline: 2px solid var(--ui-focus, #2563eb);
            outline-offset: 3px;
        }

    /* Visuel validering */

    .password-form .input-valid {
        border-color: #4a9366;
        background: #fbfefb;
    }

    /* Adgangskodekrav */

    .requirements {
        padding: 17px;
        border: 1px solid #e8dfd8;
        border-radius: 13px;
        background: #fbfaf8;
    }

    .requirements-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 10px;
    }

        .requirements-top h3 {
            margin: 0;
            font-size: 14px;
        }

        .requirements-top span {
            color: #766d66;
            font-size: 12px;
            font-weight: 750;
        }

            .requirements-top span.all-passed {
                color: #326b47;
            }

    .requirements-progress {
        margin: 13px 0 15px;
        --huset-success: #4a9366;
        --huset-soft: #e9e4df;
    }

    .requirements-list {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 10px 16px;
        margin: 0;
        padding: 0;
        list-style: none;
    }

        .requirements-list li {
            display: flex;
            align-items: center;
            gap: 8px;
            color: #77706a;
            font-size: 12px;
            line-height: 1.4;
        }

            .requirements-list li.rule-passed {
                color: #326b47;
                font-weight: 750;
            }

    .rule-icon {
        display: inline-grid;
        place-items: center;
        flex-shrink: 0;
        width: 20px;
        height: 20px;
        border-radius: 50%;
        background: #efebe6;
        font-size: 13px;
    }

    .rule-passed .rule-icon {
        background: #e0f0e5;
        color: #326b47;
    }

    /* Formularhandlinger */

    .form-actions {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 10px;
    }

    /* Tekst til skærmlæsere */

    .sr-only {
        position: absolute;
        width: 1px;
        height: 1px;
        padding: 0;
        margin: -1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
        border: 0;
    }

    /* Responsivt layout */

    @media (max-width: 600px) {
        .password-symbol {
            width: 42px;
            height: 42px;
        }

        .requirements-list {
            grid-template-columns: 1fr;
        }
    }
</style>
