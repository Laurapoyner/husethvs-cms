
<script setup>
    import {
        reactive,
        ref,
        watch,
        computed,
        onMounted,
        nextTick
    } from 'vue'
    import AdminImagePicker from '~/components/admin/media/ImagePicker.vue'

    definePageMeta({
        layout: 'admin',
        middleware: 'admin'
    })

    const route = useRoute()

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
        },
        footer: {
            showAddress: true,
            showPhone: false,
            showEmail: false,
            showSocialLinks: false
        },
        headerStyle: {
            backgroundColor: '',
            alignment: 'center',
            spacing: 'normal',
            logoSize: 'normal'
        },
        footerStyle: {
            backgroundColor: '',
            alignment: 'center',
            spacing: 'normal',
            iconSize: 'normal'
        }
    }

    const {
        data,
        status,
        error
    } = await useFetch('/api/admin/site-settings')

    const settings = reactive(
        JSON.parse(JSON.stringify(defaults))
    )

    const isSaving = ref(false)
    const errorMessage = ref('')
    const successMessage = ref('')
    const hasChanges = ref(false)

    let isLoadingSettings = false

    watch(data, value => {
        if (!value) return

        isLoadingSettings = true

        settings.siteName = value.siteName ?? 'HUSET'
        settings.logoUrl = value.logoUrl ?? ''
        settings.faviconUrl = value.faviconUrl ?? ''

        for (const key of [
            'colors',
            'typography',
            'footer',
            'headerStyle',
            'footerStyle'
        ]) {
            Object.assign(settings[key], {
                ...defaults[key],
                ...(value[key] ?? {})
            })
        }

        hasChanges.value = false
        isLoadingSettings = false
    }, { immediate: true })

    watch(settings, () => {
        if (isLoadingSettings) return

        hasChanges.value = true
        successMessage.value = ''
        errorMessage.value = ''
    }, { deep: true })

    // Åbn den rigtige sektion fra Sider → Rediger.
    async function scrollToSection() {
        if (!import.meta.client || !route.hash) return

        await nextTick()

        const target = document.getElementById(
            route.hash.slice(1)
        )

        target?.scrollIntoView({
            block: 'start',
            behavior: 'instant'
        })
    }

    onMounted(scrollToSection)
    watch(() => route.hash, scrollToSection)
    watch(status, value => {
        if (value === 'success') scrollToSection()
    })

    const fontPreview = computed(() => {
        const fonts = {
            system: 'Arial, Helvetica, sans-serif',
            modern: 'Inter, Arial, sans-serif',
            classic: 'Georgia, Times New Roman, serif'
        }

        return fonts[settings.typography.fontFamily] ??
            fonts.system
    })

    const footerOptions = [
        { key: 'showAddress', label: 'Vis adresse' },
        { key: 'showPhone', label: 'Vis telefonnummer' },
        { key: 'showEmail', label: 'Vis e-mail' },
        { key: 'showSocialLinks', label: 'Vis sociale medier' }
    ]

    const fields = [
        { key: 'primary', label: 'Primærfarve' },
        { key: 'background', label: 'Baggrundsfarve' },
        { key: 'text', label: 'Tekstfarve' },
        { key: 'surface', label: 'Sekundær baggrund' }
    ]

    function useCustomBackground(area, enabled) {
        const colorKey = area === 'headerStyle'
            ? 'background'
            : 'surface'

        settings[area].backgroundColor = enabled
            ? settings.colors[colorKey]
            : ''
    }

    function validate() {
        if (!settings.siteName.trim()) {
            return 'Skriv hjemmesidens navn.'
        }

        if (settings.siteName.length > 100) {
            return 'Navnet må højst være 100 tegn.'
        }

        for (const field of fields) {
            if (!/^#[0-9a-fA-F]{6}$/.test(settings.colors[field.key])) {
                return `Vælg en gyldig farve til ${field.label.toLowerCase()}.`
            }
        }

        for (const area of ['headerStyle', 'footerStyle']) {
            const color = settings[area].backgroundColor

            if (
                color &&
                !/^#[0-9a-fA-F]{6}$/.test(color)
            ) {
                return 'Vælg en gyldig baggrundsfarve.'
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
            await $fetch('/api/admin/site-settings', {
                method: 'PATCH',
                body: {
                    siteName: settings.siteName.trim(),
                    logoUrl: settings.logoUrl,
                    faviconUrl: settings.faviconUrl,
                    colors: { ...settings.colors },
                    typography: { ...settings.typography },
                    footer: { ...settings.footer },
                    headerStyle: { ...settings.headerStyle },
                    footerStyle: { ...settings.footerStyle }
                }
            })

            hasChanges.value = false
            successMessage.value = 'Hjemmesideindstillingerne er gemt.'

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
                    'Indstillingerne kunne ikke gemmes.'
            }
        } finally {
            isSaving.value = false
        }
    }
</script>

<template>
    <section class="settings-page">
        <header class="settings-header">
            <div>
                <h1>Hjemmesideindstillinger</h1>
                <p>
                    Administrer logo, farver, typografi,
                    header og footer.
                </p>
            </div>

            <NuxtLink to="/admin/pages" class="back-link">
                Tilbage til Sider
            </NuxtLink>
        </header>

        <p v-if="status === 'pending'">
            Henter indstillinger...
        </p>

        <MoleculesAlertMessage v-else-if="error"
                               variant="error">
            Indstillingerne kunne ikke hentes.
        </MoleculesAlertMessage>

        <form v-else
              class="settings-form"
              novalidate
              @submit.prevent="saveSettings">

            <!-- HEADER -->
            <section id="header" class="settings-card">
                <h2>Header</h2>

                <p class="card-description">
                    Headeren vises øverst på alle sider.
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

                <h3 class="subheading">Headerens udseende</h3>

                <div class="design-fields">
                    <label class="field">
                        Placering af logo og navigation
                        <select v-model="settings.headerStyle.alignment">
                            <option value="left">Venstre</option>
                            <option value="center">Centreret</option>
                            <option value="right">Højre</option>
                        </select>
                    </label>

                    <label class="field">
                        Afstand over og under indhold
                        <select v-model="settings.headerStyle.spacing">
                            <option value="compact">Lille</option>
                            <option value="normal">Normal</option>
                            <option value="spacious">Stor</option>
                        </select>
                    </label>

                    <label class="field">
                        Logostørrelse
                        <select v-model="settings.headerStyle.logoSize">
                            <option value="small">Lille</option>
                            <option value="normal">Normal</option>
                            <option value="large">Stor</option>
                        </select>
                    </label>
                </div>

                <div class="background-control">
                    <label class="footer-option">
                        <input type="checkbox"
                               :checked="Boolean(settings.headerStyle.backgroundColor)"
                               @change="useCustomBackground('headerStyle', $event.target.checked)" />
                        Brug egen baggrundsfarve
                    </label>

                    <input v-if="settings.headerStyle.backgroundColor"
                           v-model="settings.headerStyle.backgroundColor"
                           type="color"
                           aria-label="Headerens baggrundsfarve"
                           class="color-picker" />
                </div>
            </section>

            <!-- FOOTER -->
            <section id="footer" class="settings-card">
                <h2>Footer</h2>

                <p class="card-description">
                    Vælg oplysninger og udseende nederst på alle sider.
                    Oplysningerne hentes fra Virksomhedsdata og SEO.
                    <NuxtLink to="/admin/structured-data"
                              class="settings-link">
                        Rediger virksomhedsoplysninger
                    </NuxtLink>
                </p>

                <div class="footer-options">
                    <label v-for="option in footerOptions"
                           :key="option.key"
                           class="footer-option">
                        <input v-model="settings.footer[option.key]"
                               type="checkbox" />
                        <span>{{ option.label }}</span>
                    </label>
                </div>

                <h3 class="subheading">Footerens udseende</h3>

                <div class="design-fields">
                    <label class="field">
                        Tekstplacering
                        <select v-model="settings.footerStyle.alignment">
                            <option value="left">Venstre</option>
                            <option value="center">Centreret</option>
                            <option value="right">Højre</option>
                        </select>
                    </label>

                    <label class="field">
                        Afstand over og under indhold
                        <select v-model="settings.footerStyle.spacing">
                            <option value="compact">Lille</option>
                            <option value="normal">Normal</option>
                            <option value="spacious">Stor</option>
                        </select>
                    </label>

                    <label class="field">
                        Størrelse på sociale ikoner
                        <select v-model="settings.footerStyle.iconSize">
                            <option value="small">Lille</option>
                            <option value="normal">Normal</option>
                            <option value="large">Stor</option>
                        </select>
                    </label>
                </div>

                <div class="background-control">
                    <label class="footer-option">
                        <input type="checkbox"
                               :checked="Boolean(settings.footerStyle.backgroundColor)"
                               @change="useCustomBackground('footerStyle', $event.target.checked)" />
                        Brug egen baggrundsfarve
                    </label>

                    <input v-if="settings.footerStyle.backgroundColor"
                           v-model="settings.footerStyle.backgroundColor"
                           type="color"
                           aria-label="Footerens baggrundsfarve"
                           class="color-picker" />
                </div>
            </section>

            <!-- FARVER -->
            <section class="settings-card">
                <h2>Standardfarver</h2>

                <p class="card-description">
                    Standardfarver bruges på hjemmesiden.
                    Moduler med egne farver beholder deres design.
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
                    Vælg hjemmesidens standardskrifttype.
                </p>

                <label for="site-font" class="field-label">
                    Skrifttype
                </label>

                <select id="site-font"
                        v-model="settings.typography.fontFamily"
                        class="font-select">
                    <option value="system">Standard – Arial</option>
                    <option value="modern">Moderne – Inter/Arial</option>
                    <option value="classic">Klassisk – Georgia</option>
                </select>
            </section>

            <!-- FORHÅNDSVISNING -->
            <section class="settings-card">
                <h2>Forhåndsvisning</h2>

                <div class="design-preview"
                     :style="{
                         backgroundColor: settings.colors.background,
                         color: settings.colors.text,
                         fontFamily: fontPreview
                     }">
                    <div class="preview-header"
                         :style="{
                             backgroundColor:
                                 settings.headerStyle.backgroundColor ||
                                 settings.colors.background,
                             alignItems: {
                                 left: 'flex-start',
                                 center: 'center',
                                 right: 'flex-end'
                             }[settings.headerStyle.alignment],
                             paddingTop: {
                                 compact: '8px',
                                 normal: '16px',
                                 spacious: '32px'
                             }[settings.headerStyle.spacing],
                             paddingBottom: {
                                 compact: '8px',
                                 normal: '16px',
                                 spacious: '32px'
                             }[settings.headerStyle.spacing]
                         }">
                        <img v-if="settings.logoUrl"
                             :src="settings.logoUrl"
                             alt="Logo"
                             class="preview-logo"
                             :style="{
                                 maxWidth: {
                                     small: '100px',
                                     normal: '150px',
                                     large: '200px'
                                 }[settings.headerStyle.logoSize]
                             }" />

                        <strong v-else>{{ settings.siteName }}</strong>
                        <span>Forside　Om os　Kontakt</span>
                    </div>

                    <div class="preview-content">
                        <h3>Velkommen til HUSET</h3>
                        <p>
                            Eksempel på hjemmesidens standarddesign.
                        </p>
                        <span class="preview-button"
                              :style="{
                                  backgroundColor: settings.colors.primary
                              }">
                            Eksempel på knap
                        </span>
                    </div>

                    <div class="preview-footer"
                         :style="{
                             backgroundColor:
                                 settings.footerStyle.backgroundColor ||
                                 settings.colors.surface,
                             textAlign: settings.footerStyle.alignment,
                             paddingTop: {
                                 compact: '16px',
                                 normal: '32px',
                                 spacious: '48px'
                             }[settings.footerStyle.spacing],
                             paddingBottom: {
                                 compact: '16px',
                                 normal: '32px',
                                 spacious: '48px'
                             }[settings.footerStyle.spacing]
                         }">
                        © HUSET
                        <p>Eksempel på footerens udseende</p>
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
                    {{ isSaving ? 'Gemmer...' : 'Gem hjemmesideindstillinger' }}
                </AtomsBaseButton>

                <span v-if="hasChanges" class="unsaved-label">
                    Du har ugemte ændringer
                </span>
            </div>
        </form>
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

    .back-link,
    .settings-link {
        color: var(--ui-text, #222);
        text-decoration: underline;
    }

    .settings-link {
        display: inline-block;
        margin-left: 4px;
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
        scroll-margin-top: 24px;
    }

        .settings-card h2 {
            margin-bottom: 8px;
        }

    .card-description {
        margin-bottom: 24px;
        line-height: 1.5;
    }

    .branding-grid,
    .colors-grid,
    .design-fields {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 24px;
        margin-top: 24px;
    }

    .branding-field,
    .color-field,
    .field {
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

    .footer-options {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px 24px;
    }

    .footer-option {
        display: flex;
        align-items: center;
        gap: 10px;
        cursor: pointer;
    }

        .footer-option input {
            width: 18px;
            height: 18px;
        }

    .subheading {
        margin: 28px 0 12px;
        font-size: 16px;
    }

    .field {
        display: flex;
        flex-direction: column;
        gap: 8px;
        font-size: 14px;
        font-weight: 600;
    }

        .field select,
        .font-select {
            width: 100%;
            min-height: 46px;
            padding: 10px 12px;
            border: 1px solid var(--ui-border, #ddd);
            border-radius: 8px;
            background: white;
            color: #222;
            font: inherit;
            font-weight: 400;
        }

    .background-control {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 16px;
        margin-top: 24px;
    }

    .color-controls {
        display: flex;
        gap: 12px;
        align-items: center;
    }

    .color-field label,
    .field-label {
        display: block;
        margin-bottom: 8px;
        font-weight: 600;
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

    .hex-input {
        width: 100%;
        max-width: 160px;
        min-height: 46px;
        padding: 10px 12px;
        border: 1px solid var(--ui-border, #ddd);
        border-radius: 8px;
        background: white;
        color: #222;
        font: inherit;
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
        flex-direction: column;
        justify-content: center;
        gap: 12px;
        padding: 16px 24px;
        border-bottom: 2px solid #eee;
    }

        .preview-header span {
            font-size: 13px;
        }

    .preview-logo {
        display: block;
        max-height: 48px;
        object-fit: contain;
    }

    .preview-content {
        padding: 32px 24px;
    }

        .preview-content h3 {
            margin-bottom: 14px;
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

    .preview-footer {
        padding: 32px 24px;
        font-size: 14px;
    }

        .preview-footer p {
            margin: 6px 0;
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
        .colors-grid,
        .design-fields,
        .footer-options {
            grid-template-columns: 1fr;
        }

        .settings-card {
            padding: 16px;
        }
    }
</style>
