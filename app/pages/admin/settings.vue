
<script setup>import { reactive, ref, watch, computed } from 'vue'
import AdminImagePicker from '~/components/admin/media/ImagePicker.vue'

definePageMeta({
    layout: 'admin',
    middleware: 'admin'
})

const defaults = {
    siteName: 'HUSET',
    logoUrl: '',
    faviconUrl: '',
    colors: {
        primary: '#242321',
        background: '#FFFFFF',
        text: '#222222',
        surface: '#F6F4EF'
    },
    typography: {
        fontFamily: 'system'
    }
}

const {
    data,
    status,
    error,
    refresh
} = await useFetch('/api/admin/site-settings')

const settings = reactive(
    JSON.parse(JSON.stringify(defaults))
)

const isSaving = ref(false)
const errorMessage = ref('')
const successMessage = ref('')
const hasChanges = ref(false)

let isLoadingSettings = false

// Udfyld felterne med indstillingerne fra databasen.
watch(data, value => {
    if (!value) return

    isLoadingSettings = true

    settings.siteName = value.siteName ?? 'HUSET'
    settings.logoUrl = value.logoUrl ?? ''
    settings.faviconUrl = value.faviconUrl ?? ''

    Object.assign(settings.colors, {
        ...defaults.colors,
        ...(value.colors ?? {})
    })

    Object.assign(settings.typography, {
        ...defaults.typography,
        ...(value.typography ?? {})
    })

    hasChanges.value = false
    isLoadingSettings = false
}, { immediate: true })

// Marker ændringer, når brugeren redigerer.
watch(settings, () => {
    if (isLoadingSettings) return

    hasChanges.value = true
    successMessage.value = ''
    errorMessage.value = ''
}, { deep: true })

const fontPreview = computed(() => {
    const fonts = {
        system: 'Arial, Helvetica, sans-serif',
        modern: 'Inter, Arial, sans-serif',
        classic: 'Georgia, Times New Roman, serif'
    }

    return fonts[settings.typography.fontFamily] ??
        fonts.system
})

const fields = [
    { key: 'primary', label: 'Primærfarve' },
    { key: 'background', label: 'Baggrundsfarve' },
    { key: 'text', label: 'Tekstfarve' },
    { key: 'surface', label: 'Sekundær baggrund' }
]

function isHexColor(value) {
    return /^#[0-9a-fA-F]{6}$/.test(value)
}

function validate() {
    if (!settings.siteName.trim()) {
        return 'Skriv hjemmesidens navn.'
    }

    if (settings.siteName.length > 100) {
        return 'Navnet må højst være 100 tegn.'
    }

    for (const field of fields) {
        if (!isHexColor(settings.colors[field.key])) {
            return `Vælg en gyldig farve til ${field.label.toLowerCase()}.`
        }
    }

    return ''
}

async function saveSettings() {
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
            '/api/admin/site-settings',
            {
                method: 'PATCH',
                body: {
                    siteName: settings.siteName.trim(),
                    logoUrl: settings.logoUrl,
                    faviconUrl: settings.faviconUrl,
                    colors: { ...settings.colors },
                    typography: { ...settings.typography }
                }
            }
        )

        // Holder formularen og serverdata i sync.
        hasChanges.value = false
        successMessage.value =
            'Hjemmesideindstillingerne er gemt.'

        // Opdaterer offentlig branding ved næste visning.
        await refreshNuxtData('/api/site-settings')

    } catch (error) {
        const statusCode =
            error?.statusCode ??
            error?.response?.status

        if (statusCode === 400) {
            errorMessage.value =
                error?.data?.statusMessage ??
                'Kontrollér indstillingerne og prøv igen.'
        } else if (
            statusCode === 401 ||
            statusCode === 403
        ) {
            errorMessage.value =
                'Du mangler administratoradgang. Log ind igen.'
        } else {
            errorMessage.value =
                'Indstillingerne kunne ikke gemmes. Kontrollér forbindelsen.'
        }
    } finally {
        isSaving.value = false
    }
}</script>

<template>
    <section class="settings-page">
        <header class="settings-header">
            <div>
                <h1>Hjemmesideindstillinger</h1>
                <p>
                    Administrer hjemmesidens logo,
                    farver og typografi.
                </p>
            </div>

            <NuxtLink to="/admin" class="back-link">
                Tilbage til Dashboard
            </NuxtLink>
        </header>

        <p v-if="status === 'pending'">
            Henter indstillinger...
        </p>

        <template v-else>
            <MoleculesAlertMessage v-if="error"
                                   variant="error">
                Indstillingerne kunne ikke hentes.
                Kontrollér forbindelsen og genindlæs siden.
            </MoleculesAlertMessage>

            <form v-else
                  class="settings-form"
                  novalidate
                  @submit.prevent="saveSettings">
                <!-- BRANDING -->
                <section class="settings-card">
                    <h2>Branding</h2>

                    <p class="card-description">
                        Det vises i hjemmesidens header
                        og browserens fane.
                    </p>

                    <MoleculesFormField id="site-name"
                                        label="Hjemmesidens navn"
                                        required
                                        v-slot="{ id }">
                        <AtomsBaseInput :id="id"
                                        v-model="settings.siteName"
                                        maxlength="101"
                                        placeholder="HUSET" />
                    </MoleculesFormField>

                    <div class="branding-grid">
                        <div class="branding-field">
                            <h3>Logo</h3>

                            <AdminImagePicker v-model="settings.logoUrl" />
                        </div>

                        <div class="branding-field">
                            <h3>Favicon</h3>

                            <p class="field-description">
                                Brug helst et kvadratisk billede,
                                f.eks. 512 × 512 pixels.
                            </p>

                            <AdminImagePicker v-model="settings.faviconUrl" />
                        </div>
                    </div>
                </section>

                <!-- FARVER -->
                <section class="settings-card">
                    <h2>Standardfarver</h2>

                    <p class="card-description">
                        Disse farver bruges som hjemmesidens
                        standarddesign. Moduler med egne farver
                        beholder deres individuelle design.
                    </p>

                    <div class="colors-grid">
                        <div v-for="field in fields"
                             :key="field.key"
                             class="color-field">
                            <label :for="`color-${field.key}`">
                                {{ field.label }}
                            </label>

                            <div class="color-controls">
                                <input :id="`color-${field.key}`"
                                       v-model="settings.colors[field.key]"
                                       type="color"
                                       class="color-picker" />

                                <input v-model="settings.colors[field.key]"
                                       type="text"
                                       maxlength="7"
                                       class="hex-input"
                                       :aria-label="`${field.label} i HEX`" />
                            </div>
                        </div>
                    </div>
                </section>

                <!-- TYPOGRAFI -->
                <section class="settings-card">
                    <h2>Typografi</h2>

                    <p class="card-description">
                        Vælg hjemmesidens standard-skrifttype.
                    </p>

                    <label for="site-font"
                           class="field-label">
                        Skrifttype
                    </label>

                    <select id="site-font"
                            v-model="settings.typography.fontFamily"
                            class="font-select">
                        <option value="system">
                            Standard – Arial
                        </option>

                        <option value="modern">
                            Moderne – Inter/Arial
                        </option>

                        <option value="classic">
                            Klassisk – Georgia
                        </option>
                    </select>
                </section>

                <!-- PREVIEW -->
                <section class="settings-card">
                    <h2>Forhåndsvisning</h2>

                    <div class="design-preview"
                         :style="{
                            backgroundColor:
                                settings.colors.background,
                            color:
                                settings.colors.text,
                            fontFamily: fontPreview
                        }">
                        <div class="preview-header"
                             :style="{
                                borderColor:
                                    settings.colors.surface
                            }">
                            <img v-if="settings.logoUrl"
                                 :src="settings.logoUrl"
                                 alt="Logo"
                                 class="preview-logo" />

                            <strong v-else>
                                {{ settings.siteName }}
                            </strong>

                            <span>Forside　Om os　Kontakt</span>
                        </div>

                        <div class="preview-content">
                            <h3>Velkommen til HUSET</h3>

                            <p>
                                Sådan vil hjemmesidens
                                standardfarver og typografi se ud.
                            </p>

                            <span class="preview-button"
                                  :style="{
                                    backgroundColor:
                                        settings.colors.primary
                                }">
                                Eksempel på knap
                            </span>
                        </div>
                    </div>
                </section>

                <MoleculesAlertMessage v-if="errorMessage"
                                       variant="error">
                    {{ errorMessage }}
                </MoleculesAlertMessage>

                <MoleculesAlertMessage v-if="successMessage"
                                       variant="success">
                    {{ successMessage }}
                </MoleculesAlertMessage>

                <div class="form-actions">
                    <AtomsBaseButton type="submit"
                                     variant="primary"
                                     :disabled="isSaving">
                        {{
                            isSaving
                                ? 'Gemmer...'
                                : 'Gem hjemmesideindstillinger'
                        }}
                    </AtomsBaseButton>

                    <span v-if="hasChanges"
                          class="unsaved-label">
                        Du har ugemte ændringer
                    </span>
                </div>
            </form>
        </template>
    </section>
</template>

<style scoped>
    .settings-page {
        max-width: 1050px;
        margin: 0 auto;
        padding-bottom: 48px;
    }

    .settings-header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 20px;
        margin-bottom: 28px;
    }

        .settings-header h1 {
            margin-bottom: 8px;
        }

        .settings-header p,
        .card-description,
        .field-description {
            color: var(--ui-muted, #666);
        }

    .back-link {
        color: var(--ui-text, #222);
        text-decoration: underline;
    }

    .settings-form {
        display: flex;
        flex-direction: column;
        gap: 22px;
    }

    .settings-card {
        padding: 24px;
        background: var(--ui-surface, white);
        border: 1px solid var(--ui-border, #ddd);
        border-radius: 16px;
    }

        .settings-card h2 {
            margin-bottom: 8px;
        }

    .card-description {
        margin-bottom: 24px;
    }

    .branding-grid,
    .colors-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 24px;
        margin-top: 24px;
    }

    .branding-field,
    .color-field {
        min-width: 0;
    }

        .branding-field h3 {
            font-size: 16px;
            margin-bottom: 12px;
        }

    .field-description {
        font-size: 13px;
        line-height: 1.5;
    }

    .color-field label,
    .field-label {
        display: block;
        margin-bottom: 8px;
        font-weight: 600;
    }

    .color-controls {
        display: flex;
        gap: 12px;
        align-items: center;
    }

    .color-picker {
        width: 52px;
        height: 46px;
        padding: 3px;
        cursor: pointer;
        background: white;
        border: 1px solid #ddd;
        border-radius: 8px;
    }

    .hex-input,
    .font-select {
        width: 100%;
        min-height: 46px;
        padding: 10px 12px;
        border: 1px solid var(--ui-border, #ddd);
        border-radius: 8px;
        background: white;
        color: #222;
        font: inherit;
    }

    .hex-input {
        max-width: 160px;
    }

    .font-select {
        max-width: 380px;
    }

    .design-preview {
        overflow: hidden;
        border: 1px solid #ddd;
        border-radius: 12px;
    }

    .preview-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        padding: 16px 24px;
        border-bottom: 2px solid;
        flex-wrap: wrap;
    }

    .preview-logo {
        display: block;
        max-width: 150px;
        max-height: 48px;
        object-fit: contain;
    }

    .preview-header span {
        font-size: 13px;
    }

    .preview-content {
        padding: 32px 24px;
    }

        .preview-content h3 {
            margin-bottom: 14px;
            font-family: inherit;
            font-size: 26px;
        }

        .preview-content p {
            margin-bottom: 20px;
        }

    .preview-button {
        display: inline-flex;
        padding: 12px 20px;
        border-radius: 8px;
        color: white;
        font-size: 13px;
        font-weight: 600;
    }

    .form-actions {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 16px;
    }

    .unsaved-label {
        color: #745600;
        font-size: 13px;
    }

    @media (max-width: 700px) {
        .branding-grid,
        .colors-grid {
            grid-template-columns: 1fr;
        }

        .settings-card {
            padding: 16px;
        }
    }
</style>
