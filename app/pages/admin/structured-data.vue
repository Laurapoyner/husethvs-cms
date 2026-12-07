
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
        <MoleculesAdminPageHeader title="Virksomhedsdata og SEO"
                                  description="Globale virksomhedsoplysninger til søgemaskiner."
                                  back-to="/admin/"
                                  back-label="Gå tilbage" />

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
            <MoleculesAdminCard title="Aktivering">

                <div class="card-fields">
                    <label class="checkbox-line">
                        <AtomsBaseCheckbox v-model="settings.enabled" />

                        Aktivér strukturerede virksomhedsdata
                    </label>

                    <p class="help">
                        Når funktionen er aktiv, tilføjes
                        JSON-LD automatisk til offentlige sider.
                    </p>
                </div>

            </MoleculesAdminCard>

            <!-- VIRKSOMHEDSOPLYSNINGER -->
            <MoleculesAdminCard title="Virksomhedsoplysninger">

                <div class="card-fields">

                    <MoleculesFormField id="business-type"
                                        label="Virksomhedstype">

                        <AtomsBaseSelect id="business-type"
                                         v-model="settings.businessType"
                                         :options="types" />

                    </MoleculesFormField>

                    <MoleculesFormField id="business-name"
                                        label="Virksomhedens navn">

                        <AtomsBaseInput id="business-name"
                                        v-model="settings.name"
                                        maxlength="150"
                                        placeholder="Virksomhedens navn" />

                    </MoleculesFormField>

                    <MoleculesFormField id="business-description"
                                        label="Virksomhedsbeskrivelse">

                        <AtomsBaseTextarea id="business-description"
                                           v-model="settings.description"
                                           maxlength="1000"
                                           rows="4"
                                           placeholder="Fortæl kort om virksomheden" />

                    </MoleculesFormField>

                </div>

            </MoleculesAdminCard>

            <!-- ADRESSE -->
            <MoleculesAdminCard title="Adresse og kontakt">

                <div class="card-fields">

                    <MoleculesFormField id="street"
                                        label="Adresse">

                        <AtomsBaseInput id="street"
                                        v-model="settings.streetAddress"
                                        maxlength="250" />

                    </MoleculesFormField>

                    <div class="field-grid">

                        <MoleculesFormField id="postal"
                                            label="Postnummer">

                            <AtomsBaseInput id="postal"
                                            v-model="settings.postalCode"
                                            maxlength="30" />

                        </MoleculesFormField>

                        <MoleculesFormField id="city"
                                            label="By">

                            <AtomsBaseInput id="city"
                                            v-model="settings.city"
                                            maxlength="100" />

                        </MoleculesFormField>

                    </div>

                    <MoleculesFormField id="country"
                                        label="Landekode"
                                        hint="Brug to bogstaver, f.eks. DK."
                                        v-slot="{ id, describedBy }">

                        <AtomsBaseInput :id="id"
                                        v-model="settings.country"
                                        maxlength="2"
                                        placeholder="DK"
                                        :aria-describedby="describedBy" />

                    </MoleculesFormField>

                    <div class="field-grid">

                        <MoleculesFormField id="phone"
                                            label="Telefon">

                            <AtomsBaseInput id="phone"
                                            v-model="settings.telephone"
                                            type="tel"
                                            maxlength="50" />

                        </MoleculesFormField>

                        <MoleculesFormField id="email"
                                            label="E-mail">

                            <AtomsBaseInput id="email"
                                            v-model="settings.email"
                                            type="email"
                                            maxlength="254" />

                        </MoleculesFormField>

                    </div>

                </div>

            </MoleculesAdminCard>

            <!-- ÅBNINGSTIDER -->
            <MoleculesAdminCard title="Åbningstider"
                                description="Angiv de normale åbningstider. Særlige helligdage håndteres ikke her.">

                <div v-for="(day, index) in settings.openingHours"
                     :key="day.day"
                     class="day-row">

                    <strong>
                        {{ days[index].label }}
                    </strong>

                    <label class="checkbox-line">

                        <AtomsBaseCheckbox v-model="day.closed" />

                        Lukket
                    </label>

                    <AtomsBaseInput v-model="day.opens"
                                    type="time"
                                    :disabled="day.closed"
                                    :aria-label="`Åbner ${days[index].label}`" />

                    <span class="time-separator">
                        til
                    </span>

                    <AtomsBaseInput v-model="day.closes"
                                    type="time"
                                    :disabled="day.closed"
                                    :aria-label="`Lukker ${days[index].label}`" />

                </div>

            </MoleculesAdminCard>

            <!-- SOCIALE MEDIER -->
            <MoleculesAdminCard title="Sociale medier">

                <SocialProfilesEditor v-model="settings.socialProfiles" />

            </MoleculesAdminCard>

            <!-- FEEDBACK -->
            <MoleculesAlertMessage v-if="errorMessage"
                                   variant="error">

                {{ errorMessage }}

            </MoleculesAlertMessage>

            <MoleculesAlertMessage v-if="successMessage"
                                   variant="success">

                {{ successMessage }}

            </MoleculesAlertMessage>

            <!-- GEMMEHANDLINGER -->
            <!-- GEMMEHANDLINGER -->
            <MoleculesAdminFormActions :saving="isSaving"
                                       :disabled="!hasChanges"
                                       :dirty="hasChanges"
                                       :saved="!!successMessage"
                                       sticky>

                <template v-if="errorMessage" #feedback>

                    <MoleculesAlertMessage variant="error">

                        {{ errorMessage }}

                    </MoleculesAlertMessage>

                </template>

            </MoleculesAdminFormActions>


        </form>
    </div>
</template>

<style scoped>
    .business-page {
        max-width: 1000px;
        margin: 0 auto;
        padding-bottom: 48px;
    }

    .form {
        display: flex;
        flex-direction: column;
        gap: 20px;
    }

    .card-fields {
        display: flex;
        flex-direction: column;
        gap: 18px;
    }

    .field-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 16px;
    }

    .help {
        margin: 0;
        color: #72706a;
        font-size: 13px;
        line-height: 1.5;
    }

    .checkbox-line {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        font-size: 13px;
    }

    .day-row {
        display: grid;
        grid-template-columns: 110px 85px minmax(0, 1fr) 30px minmax(0, 1fr);
        align-items: center;
        gap: 12px;
        padding: 12px 0;
        border-top: 1px solid #eeece6;
    }

    .time-separator {
        text-align: center;
        color: #72706a;
    }

    @media (max-width: 700px) {
        .field-grid {
            grid-template-columns: 1fr;
        }

        .day-row {
            grid-template-columns: 1fr 1fr;
        }

            .day-row strong {
                grid-column: 1 / -1;
            }

        .time-separator {
            display: none;
        }
    }
</style>
