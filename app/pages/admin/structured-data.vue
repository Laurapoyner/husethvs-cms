
<script setup>
    import { reactive, ref, computed, watch } from 'vue'
    import SocialProfilesEditor from '~/components/admin/structured-data/SocialProfilesEditor.vue'

    definePageMeta({
        layout: 'admin',
        middleware: 'admin'
    })

    const days = [
        { key: 'Monday', label: 'Mandag' },
        { key: 'Tuesday', label: 'Tirsdag' },
        { key: 'Wednesday', label: 'Onsdag' },
        { key: 'Thursday', label: 'Torsdag' },
        { key: 'Friday', label: 'Fredag' },
        { key: 'Saturday', label: 'Lørdag' },
        { key: 'Sunday', label: 'Søndag' }
    ]

    const types = [
        { value: 'Organization', label: 'Organisation' },
        { value: 'LocalBusiness', label: 'Lokal virksomhed' },
        { value: 'Store', label: 'Butik' },
        { value: 'ClothingStore', label: 'Tøjbutik' },
        { value: 'Restaurant', label: 'Restaurant' },
        { value: 'ProfessionalService', label: 'Servicevirksomhed' }
    ]

    const defaults = {
        enabled: false,
        businessType: 'ClothingStore',
        name: '',
        description: '',
        streetAddress: '',
        postalCode: '',
        city: '',
        country: 'DK',
        telephone: '',
        email: '',
        socialProfiles: [],
        openingHours: days.map(day => ({
            day: day.key,
            closed: ['Saturday', 'Sunday'].includes(day.key),
            opens: '10:00',
            closes: '17:00'
        }))
    }

    const {
        data,
        status,
        error
    } = await useFetch('/api/admin/structured-data')

    const settings = reactive(
        JSON.parse(JSON.stringify(defaults))
    )

    const savedSnapshot = ref('')
    const isSaving = ref(false)
    const errorMessage = ref('')
    const successMessage = ref('')

    // Registrerer ændringer i alle indstillinger.
    function snapshot() {
        return JSON.stringify(settings)
    }

    watch(data, value => {
        if (!value) return

        Object.assign(
            settings,
            JSON.parse(JSON.stringify({
                ...defaults,
                ...value
            }))
        )

        savedSnapshot.value = snapshot()
    }, { immediate: true })

    const hasChanges = computed(() =>
        savedSnapshot.value !== snapshot()
    )

    const dayLabels = Object.fromEntries(
        days.map(day => [day.key, day.label])
    )

    function validate() {
        if (settings.enabled) {
            if (!settings.name.trim()) {
                return 'Skriv virksomhedens navn.'
            }

            if (
                !settings.streetAddress.trim() ||
                !settings.postalCode.trim() ||
                !settings.city.trim()
            ) {
                return 'Udfyld adresse, postnummer og by.'
            }
        }

        for (const profile of settings.socialProfiles) {
            const name = profile.label?.trim() || ''
            const url = profile.url?.trim() || ''

            // Nye, helt tomme custom-rækker må gerne stå.
            if (
                profile.platform === 'custom' &&
                !name &&
                !url
            ) {
                continue
            }

            if (profile.platform === 'custom' && !name) {
                return 'Giv dit eget link et navn.'
            }

            try {
                const parsed = new URL(url)

                if (
                    !['http:', 'https:'].includes(parsed.protocol) ||
                    !parsed.hostname
                ) {
                    return `Kontrollér linket til ${name}.`
                }
            } catch {
                return `Kontrollér linket til ${name}.`
            }
        }

        for (const day of settings.openingHours) {
            if (!day.closed && day.opens >= day.closes) {
                return `Kontrollér åbningstiderne for ${dayLabels[day.day]
                    }.`
            }
        }

        return ''
    }

    async function save() {
        if (isSaving.value) return

        errorMessage.value = ''
        successMessage.value = ''

        const validationError = validate()

        if (validationError) {
            errorMessage.value = validationError
            return
        }

        isSaving.value = true

        try {
            const response = await $fetch(
                '/api/admin/structured-data',
                {
                    method: 'PATCH',
                    body: {
                        ...settings,
                        socialProfiles: settings.socialProfiles
                    }
                }
            )

            // Behold kun formularens felter.
            for (const key of Object.keys(defaults)) {
                settings[key] = JSON.parse(
                    JSON.stringify(response[key])
                )
            }

            savedSnapshot.value = snapshot()
            successMessage.value =
                'Virksomhedsoplysningerne er gemt.'

        } catch (requestError) {
            errorMessage.value =
                requestError?.data?.statusMessage ||
                'Oplysningerne kunne ikke gemmes.'
        } finally {
            isSaving.value = false
        }
    }
</script>

<template>
    <div class="business-page">
        <header class="page-header">
            <div>
                <h1>Virksomhedsdata og SEO</h1>
                <p>
                    Globale virksomhedsoplysninger til
                    Schema.org og søgemaskiner.
                </p>
            </div>

            <NuxtLink to="/admin/settings">
                Hjemmesideindstillinger
            </NuxtLink>
        </header>

        <p v-if="status === 'pending'">
            Henter virksomhedsoplysninger...
        </p>

        <MoleculesAlertMessage v-else-if="error"
                               variant="error">
            Oplysningerne kunne ikke hentes.
        </MoleculesAlertMessage>

        <form v-else
              class="form"
              @submit.prevent="save">
            <!-- AKTIVERING -->
            <section class="card">
                <h2>Aktivering</h2>

                <label class="checkbox-line">
                    <input v-model="settings.enabled"
                           type="checkbox" />
                    Aktivér strukturerede virksomhedsdata
                </label>

                <p class="help">
                    Når funktionen er aktiv, tilføjes
                    JSON-LD automatisk til offentlige sider.
                </p>
            </section>

            <!-- VIRKSOMHEDSOPLYSNINGER -->
            <section class="card">
                <h2>Virksomhedsoplysninger</h2>

                <div class="field">
                    <label for="business-type">
                        Virksomhedstype
                    </label>

                    <select id="business-type"
                            v-model="settings.businessType">
                        <option v-for="type in types"
                                :key="type.value"
                                :value="type.value">
                            {{ type.label }}
                        </option>
                    </select>
                </div>

                <div class="field">
                    <label for="business-name">
                        Virksomhedens navn
                    </label>

                    <input id="business-name"
                           v-model="settings.name"
                           maxlength="150"
                           placeholder="HUSET" />
                </div>

                <div class="field">
                    <label for="business-description">
                        Virksomhedsbeskrivelse
                    </label>

                    <textarea id="business-description"
                              v-model="settings.description"
                              maxlength="1000"
                              rows="4"
                              placeholder="Fortæl kort om virksomheden" />
                </div>
            </section>

            <!-- ADRESSE -->
            <section class="card">
                <h2>Adresse og kontakt</h2>

                <div class="field">
                    <label for="street">Adresse</label>

                    <input id="street"
                           v-model="settings.streetAddress"
                           maxlength="250" />
                </div>

                <div class="field-grid">
                    <div class="field">
                        <label for="postal">Postnummer</label>

                        <input id="postal"
                               v-model="settings.postalCode"
                               maxlength="30" />
                    </div>

                    <div class="field">
                        <label for="city">By</label>

                        <input id="city"
                               v-model="settings.city"
                               maxlength="100" />
                    </div>
                </div>

                <div class="field">
                    <label for="country">Landekode</label>

                    <input id="country"
                           v-model="settings.country"
                           maxlength="2"
                           placeholder="DK" />

                    <p class="help">
                        Brug to bogstaver, f.eks. DK.
                    </p>
                </div>

                <div class="field-grid">
                    <div class="field">
                        <label for="phone">Telefon</label>

                        <input id="phone"
                               v-model="settings.telephone"
                               type="tel"
                               maxlength="50" />
                    </div>

                    <div class="field">
                        <label for="email">E-mail</label>

                        <input id="email"
                               v-model="settings.email"
                               type="email"
                               maxlength="254" />
                    </div>
                </div>
            </section>

            <!-- ÅBNINGSTIDER -->
            <section class="card">
                <h2>Åbningstider</h2>

                <p class="help">
                    Angiv de normale åbningstider.
                    Særlige helligdage håndteres ikke her.
                </p>

                <div v-for="(day, index) in settings.openingHours"
                     :key="day.day"
                     class="day-row">
                    <strong>
                        {{ days[index].label }}
                    </strong>

                    <label class="checkbox-line">
                        <input v-model="day.closed"
                               type="checkbox" />
                        Lukket
                    </label>

                    <input v-model="day.opens"
                           type="time"
                           :disabled="day.closed"
                           :aria-label="`Åbner ${days[index].label}`" />

                    <span>til</span>

                    <input v-model="day.closes"
                           type="time"
                           :disabled="day.closed"
                           :aria-label="`Lukker ${days[index].label}`" />
                </div>
            </section>

            <!-- SOCIALE MEDIER -->
            <section class="card">
                <h2>Sociale medier</h2>

                <SocialProfilesEditor v-model="settings.socialProfiles" />
            </section>

            <!-- FEEDBACK -->
            <MoleculesAlertMessage v-if="errorMessage"
                                   variant="error">
                {{ errorMessage }}
            </MoleculesAlertMessage>

            <MoleculesAlertMessage v-if="successMessage"
                                   variant="success">
                {{ successMessage }}
            </MoleculesAlertMessage>

            <div class="actions">
                <AtomsBaseButton type="submit"
                                 :disabled="isSaving || !hasChanges">
                    {{
                        isSaving
                            ? 'Gemmer...'
                            : 'Gem virksomhedsoplysninger'
                    }}
                </AtomsBaseButton>

                <span v-if="hasChanges" class="unsaved">
                    Ugemte ændringer
                </span>
            </div>
        </form>
    </div>
</template>

<style scoped>
    .business-page {
        max-width: 1000px;
        margin: 0 auto;
        padding-bottom: 48px;
    }

    .page-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        flex-wrap: wrap;
        gap: 20px;
        margin-bottom: 28px;
    }

        .page-header h1 {
            margin: 0 0 8px;
        }

        .page-header p,
        .help {
            color: #72706a;
        }

        .page-header a {
            color: #191919;
            text-decoration: underline;
        }

    .form {
        display: flex;
        flex-direction: column;
        gap: 20px;
    }

    .card {
        display: flex;
        flex-direction: column;
        gap: 18px;
        padding: 24px;
        background: white;
        border: 1px solid #dedbd3;
        border-radius: 18px;
    }

        .card h2 {
            margin: 0;
            font-size: 20px;
        }

    .field {
        display: flex;
        flex-direction: column;
        gap: 8px;
        min-width: 0;
    }

        .field > label {
            font-size: 13px;
            font-weight: 600;
        }

        .field input,
        .field select,
        .field textarea,
        .day-row input[type="time"] {
            width: 100%;
            min-height: 42px;
            padding: 10px 12px;
            background: white;
            color: #191919;
            border: 1px solid #dedbd3;
            border-radius: 10px;
            font: inherit;
            box-sizing: border-box;
        }

    .field-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 16px;
    }

    .help {
        margin: 0;
        font-size: 13px;
        line-height: 1.5;
    }

    .checkbox-line {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        font-size: 13px;
    }

        .checkbox-line input {
            width: 18px;
            height: 18px;
        }

    .day-row {
        display: grid;
        grid-template-columns: 110px 85px 1fr 30px 1fr;
        align-items: center;
        gap: 12px;
        padding: 12px 0;
        border-top: 1px solid #eeece6;
    }

        .day-row span {
            text-align: center;
            color: #72706a;
        }

    .actions {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 16px;
    }

    .unsaved {
        color: #8a6418;
        font-size: 13px;
    }

    @media (max-width: 700px) {
        .card {
            padding: 16px;
        }

        .field-grid {
            grid-template-columns: 1fr;
        }

        .day-row {
            grid-template-columns: 1fr 1fr;
        }

            .day-row strong {
                grid-column: 1 / -1;
            }

            .day-row span {
                display: none;
            }
    }
</style>
