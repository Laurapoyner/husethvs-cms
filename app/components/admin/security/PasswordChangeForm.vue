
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
    <section id="password"
             class="password-card"
             aria-labelledby="password-title">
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

        <form class="password-form"
              @submit.prevent="changePassword">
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
            <div class="field">
                <label for="old-password">
                    Nuværende adgangskode
                </label>

                <input id="old-password"
                       v-model="form.current"
                       :type="showPasswords ? 'text' : 'password'"
                       autocomplete="current-password"
                       placeholder="Indtast din nuværende kode"
                       required />

                <small>
                    Den nuværende kode kontrolleres først,
                    når du gemmer.
                </small>
            </div>

            <!-- NY ADGANGSKODE -->
            <div class="field">
                <label for="new-password">
                    Ny adgangskode
                </label>

                <input id="new-password"
                       v-model="form.next"
                       :type="showPasswords ? 'text' : 'password'"
                       :class="{
                        'input-valid': newPasswordValid
                    }"
                       :aria-invalid="
                       form.next.length> 0 &&
                !newPasswordValid
                "
                autocomplete="new-password"
                placeholder="Vælg en ny adgangskode"
                aria-describedby="password-requirements"
                required
                />
            </div>

            <!-- GENTAG ADGANGSKODE -->
            <div class="field">
                <label for="confirm-password">
                    Gentag ny adgangskode
                </label>

                <input id="confirm-password"
                       v-model="form.confirm"
                       :type="showPasswords ? 'text' : 'password'"
                       :class="{
                        'input-valid': confirmationValid
                    }"
                       :aria-invalid="
                       form.confirm.length> 0 &&
                !confirmationValid
                "
                autocomplete="new-password"
                placeholder="Gentag den nye kode"
                required
                />
            </div>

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

                <div class="requirements-track"
                     aria-hidden="true">
                    <span :style="{
                            width: `${
                                passedCount /
                                passwordRules.length *
                                100
                            }%`
                        }"></span>
                </div>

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
                    </li>
                </ul>
            </div>

            <p v-if="errorMessage"
               class="form-error"
               role="alert">
                {{ errorMessage }}
            </p>

            <!-- KNAPPER -->
            <div class="form-actions">
                <button type="submit"
                        class="save-button"
                        :disabled="!canSubmit">
                    {{
                        saving
                            ? 'Gemmer…'
                            : 'Skift adgangskode'
                    }}
                </button>

                <button type="button"
                        class="reset-button"
                        :disabled="saving"
                        @click="clearFields">
                    Ryd felter
                </button>
            </div>
        </form>
    </section>
</template>

<style scoped>
    .password-card {
        margin-top: 24px;
        padding: 23px;
        border: 1px solid #e8dfd8;
        border-radius: 20px;
        background: #fff;
        box-shadow: 0 4px 16px rgba(49, 37, 28, .04);
        scroll-margin-top: 100px;
    }

    .password-header {
        display: flex;
        align-items: flex-start;
        gap: 16px;
        margin-bottom: 23px;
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
        color: #72706a;
        font-size: 13px;
        line-height: 1.5;
    }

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

    .field {
        display: grid;
        gap: 7px;
    }

        .field label {
            font-size: 13px;
            font-weight: 750;
        }

        .field input {
            box-sizing: border-box;
            width: 100%;
            min-height: 48px;
            padding: 11px 14px;
            border: 1px solid #d5c7be;
            border-radius: 11px;
            background: #fff;
            color: #242321;
            font: inherit;
            transition: border-color .15s, background .15s;
        }

            .field input::placeholder {
                color: #938b85;
            }

            .field input.input-valid {
                border-color: #4a9366;
                background: #fbfefb;
            }

        .field small {
            color: #827a73;
            font-size: 12px;
        }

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
        gap: 10px;
        flex-wrap: wrap;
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

    .requirements-track {
        height: 6px;
        margin: 13px 0 15px;
        background: #e9e4df;
        border-radius: 99px;
        overflow: hidden;
    }

        .requirements-track span {
            display: block;
            height: 100%;
            background: #4a9366;
            border-radius: inherit;
            transition: width .15s;
        }

    .requirements-list {
        display: grid;
        grid-template-columns: repeat( 2, minmax(0, 1fr) );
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

    .form-error {
        margin: 0;
        color: #a72c2c;
        font-size: 13px;
    }

    .form-actions {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
    }

    .save-button,
    .reset-button {
        min-height: 45px;
        padding: 10px 17px;
        border-radius: 11px;
        font: inherit;
        font-size: 13px;
        font-weight: 750;
        cursor: pointer;
    }

    .save-button {
        background: #302c29;
        color: #fff;
        border: 1px solid #302c29;
    }

        .save-button:hover:not(:disabled) {
            background: #494039;
        }

        .save-button:disabled {
            opacity: .45;
            cursor: not-allowed;
        }

    .reset-button {
        background: #fff;
        color: #302c29;
        border: 1px solid #d5c7be;
    }

        .reset-button:hover:not(:disabled) {
            background: #faf6f2;
        }

    .password-form :is(button, input):focus-visible {
        outline: 2px solid #3475a5;
        outline-offset: 3px;
    }

    @media (max-width: 600px) {
        .password-card {
            padding: 16px;
        }

        .password-symbol {
            width: 42px;
            height: 42px;
        }

        .requirements-list {
            grid-template-columns: 1fr;
        }
    }

    @media (prefers-reduced-motion: reduce) {
        .requirements-track span,
        .field input {
            transition: none;
        }
    }
</style>
