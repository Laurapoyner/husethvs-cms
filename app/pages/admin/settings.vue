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

    import {
        siteFontOptions,
        siteFontChoices
    } from '#shared/siteFonts.js'

    definePageMeta({
        layout: 'admin',
        middleware: 'admin'
    })

    const route = useRoute()

    const defaults = {
        siteName: 'Min hjemmeside',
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

    // Indlæser hjemmesidens gemte indstillinger.
    watch(data, value => {
        if (!value) return

        isLoadingSettings = true

        settings.siteName = value.siteName ?? defaults.siteName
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

    // Registrerer ændringer i formularen.
    watch(settings, () => {
        if (isLoadingSettings) return

        hasChanges.value = true
        successMessage.value = ''
        errorMessage.value = ''
    }, { deep: true })

    // Åbner den valgte sektion via URL'ens hash.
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

    // Skrifttype til forhåndsvisning.
    const fontPreview = computed(() =>
        siteFontOptions[settings.typography.fontFamily] ??
        siteFontOptions.system
    )

    // Hjemmesidens navn i forhåndsvisningen.
    const previewSiteName = computed(() =>
        settings.siteName.trim() || defaults.siteName
    )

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

    // Aktiverer eller deaktiverer individuelle baggrundsfarver.
    function useCustomBackground(area, enabled) {
        const colorKey = area === 'headerStyle'
            ? 'background'
            : 'surface'

        settings[area].backgroundColor = enabled
            ? settings.colors[colorKey]
            : ''
    }

    // Validerer formularens indstillinger.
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

    // Gemmer hjemmesidens indstillinger.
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

        <MoleculesAdminPageHeader title="Hjemmesideindstillinger"
                                  description="Administrer logo, farver, typografi, header og footer."
                                  back-to="/admin"
                                  back-label="Gå tilbage" />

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
            <MoleculesAdminCard id="header"
                                class="settings-card"
                                title="Header"
                                description="Headeren vises øverst på alle sider.">

                <MoleculesFormField id="site-name"
                                    label="Hjemmesidens navn"
                                    required
                                    v-slot="{ id }">

                    <AtomsBaseInput :id="id"
                                    v-model="settings.siteName"
                                    maxlength="101"
                                    placeholder="Hjemmesidens navn" />

                </MoleculesFormField>

                <!-- LOGO OG FAVICON -->
                <div class="branding-grid">

                    <div class="branding-field">

                        <div class="branding-heading">

                            <h3>Logo</h3>

                            <p class="field-description">
                                Hjemmesidens logo.
                            </p>

                        </div>

                        <AdminImagePicker v-model="settings.logoUrl"
                                          aligned-preview />

                    </div>

                    <div class="branding-field">

                        <div class="branding-heading">

                            <h3>Favicon</h3>

                            <p class="field-description">
                                Brug helst et kvadratisk billede,
                                f.eks. 512 × 512 pixels.
                            </p>

                        </div>

                        <AdminImagePicker v-model="settings.faviconUrl"
                                          aligned-preview />

                    </div>

                </div>

                <h3 class="subheading">
                    Headerens udseende
                </h3>

                <div class="design-fields">

                    <MoleculesFormField id="header-alignment"
                                        label="Placering af logo og navigation">

                        <AtomsBaseSelect id="header-alignment"
                                         v-model="settings.headerStyle.alignment"
                                         :options="[
                                { value: 'left', label: 'Venstre' },
                                { value: 'center', label: 'Centreret' },
                                { value: 'right', label: 'Højre' }
                            ]" />

                    </MoleculesFormField>

                    <MoleculesFormField id="header-spacing"
                                        label="Afstand over og under indhold">

                        <AtomsBaseSelect id="header-spacing"
                                         v-model="settings.headerStyle.spacing"
                                         :options="[
                                { value: 'compact', label: 'Lille' },
                                { value: 'normal', label: 'Normal' },
                                { value: 'spacious', label: 'Stor' }
                            ]" />

                    </MoleculesFormField>

                    <MoleculesFormField id="header-logo-size"
                                        label="Logostørrelse">

                        <AtomsBaseSelect id="header-logo-size"
                                         v-model="settings.headerStyle.logoSize"
                                         :options="[
                                { value: 'small', label: 'Lille' },
                                { value: 'normal', label: 'Normal' },
                                { value: 'large', label: 'Stor' }
                            ]" />

                    </MoleculesFormField>

                </div>

                <div class="background-control">

                    <label class="footer-option">

                        <AtomsBaseCheckbox :model-value="
                                Boolean(settings.headerStyle.backgroundColor)
                            "
                                           @update:model-value="
                                useCustomBackground('headerStyle', $event)
                            " />

                        Brug egen baggrundsfarve

                    </label>

                    <input v-if="settings.headerStyle.backgroundColor"
                           v-model="settings.headerStyle.backgroundColor"
                           type="color"
                           aria-label="Headerens baggrundsfarve"
                           class="color-picker" />

                </div>

            </MoleculesAdminCard>

            <!-- FOOTER -->
            <MoleculesAdminCard id="footer"
                                class="settings-card"
                                title="Footer">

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

                        <AtomsBaseCheckbox v-model="settings.footer[option.key]" />

                        <span>{{ option.label }}</span>

                    </label>

                </div>

                <h3 class="subheading">
                    Footerens udseende
                </h3>

                <div class="design-fields">

                    <MoleculesFormField id="footer-alignment"
                                        label="Tekstplacering">

                        <AtomsBaseSelect id="footer-alignment"
                                         v-model="settings.footerStyle.alignment"
                                         :options="[
                                { value: 'left', label: 'Venstre' },
                                { value: 'center', label: 'Centreret' },
                                { value: 'right', label: 'Højre' }
                            ]" />

                    </MoleculesFormField>

                    <MoleculesFormField id="footer-spacing"
                                        label="Afstand over og under indhold">

                        <AtomsBaseSelect id="footer-spacing"
                                         v-model="settings.footerStyle.spacing"
                                         :options="[
                                { value: 'compact', label: 'Lille' },
                                { value: 'normal', label: 'Normal' },
                                { value: 'spacious', label: 'Stor' }
                            ]" />

                    </MoleculesFormField>

                    <MoleculesFormField id="footer-icon-size"
                                        label="Størrelse på sociale ikoner">

                        <AtomsBaseSelect id="footer-icon-size"
                                         v-model="settings.footerStyle.iconSize"
                                         :options="[
                                { value: 'small', label: 'Lille' },
                                { value: 'normal', label: 'Normal' },
                                { value: 'large', label: 'Stor' }
                            ]" />

                    </MoleculesFormField>

                </div>

                <div class="background-control">

                    <label class="footer-option">

                        <AtomsBaseCheckbox :model-value="
                                Boolean(settings.footerStyle.backgroundColor)
                            "
                                           @update:model-value="
                                useCustomBackground('footerStyle', $event)
                            " />

                        Brug egen baggrundsfarve

                    </label>

                    <input v-if="settings.footerStyle.backgroundColor"
                           v-model="settings.footerStyle.backgroundColor"
                           type="color"
                           aria-label="Footerens baggrundsfarve"
                           class="color-picker" />

                </div>

            </MoleculesAdminCard>

            <!-- STANDARD­FARVER -->
            <MoleculesAdminCard title="Standardfarver"
                                description="Standardfarver bruges på hjemmesiden. Moduler med egne farver beholder deres design.">

                <div class="colors-grid">

                    <MoleculesColorField v-for="field in fields"
                                         :key="field.key"
                                         :id="`color-${field.key}`"
                                         :label="field.label"
                                         v-model="settings.colors[field.key]" />

                </div>

            </MoleculesAdminCard>

            <!-- TYPOGRAFI -->
            <MoleculesAdminCard title="Typografi"
                                description="Vælg hjemmesidens standardskrifttype.">

                <div class="font-field">

                    <MoleculesFormField id="site-font"
                                        label="Skrifttype">

                        <AtomsBaseSelect id="site-font"
                                         v-model="settings.typography.fontFamily"
                                         :options="siteFontChoices" />

                    </MoleculesFormField>

                </div>

            </MoleculesAdminCard>

            <!-- FORHÅNDSVISNING -->
            <MoleculesAdminCard title="Forhåndsvisning">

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

                        <strong v-else>
                            {{ previewSiteName }}
                        </strong>

                        <span>Forside　Om os　Kontakt</span>

                    </div>

                    <div class="preview-content">

                        <h3>
                            Velkommen til {{ previewSiteName }}
                        </h3>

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

                        © {{ previewSiteName }}

                        <p>
                            Eksempel på footerens udseende
                        </p>

                    </div>

                </div>

            </MoleculesAdminCard>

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

    </section>
</template>

<style scoped>
    .settings-page {
        max-width: 1050px;
        margin: 0 auto;
        padding-bottom: 48px;
    }

    .settings-form {
        display: flex;
        flex-direction: column;
        gap: 22px;
    }

    .settings-card {
        scroll-margin-top: 24px;
    }

    .card-description {
        margin: 0 0 24px;
        color: var(--huset-muted, #72706a);
        line-height: 1.5;
        font-size: 13px;
    }

    .settings-link {
        display: inline-block;
        margin-left: 4px;
        color: var(--huset-text, #191919);
        text-decoration: underline;
    }

    /* Logo og favicon */

    .branding-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        column-gap: 24px;
        row-gap: 12px;
        margin-top: 24px;
    }

    .branding-field {
        display: grid;
        grid-row: span 2;
        grid-template-rows: subgrid;
        min-width: 0;
    }

    .branding-heading h3 {
        margin: 0 0 8px;
        font-size: 16px;
    }

    .branding-heading p {
        margin: 0;
    }

    .field-description {
        color: var(--huset-muted, #72706a);
        font-size: 13px;
        line-height: 1.5;
    }

    /* Formularfelter */

    .colors-grid,
    .design-fields {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 24px;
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

    .subheading {
        margin: 28px 0 12px;
        font-size: 16px;
    }

    .background-control {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 16px;
        margin-top: 24px;
    }

    .color-picker {
        width: 52px;
        height: 46px;
        padding: 3px;
        cursor: pointer;
        background: white;
        border: 1px solid var(--huset-border, #dedbd3);
        border-radius: var(--huset-radius-control, 14px);
    }

    .font-field {
        max-width: 380px;
    }

    /* Forhåndsvisning */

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
            color: inherit;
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

    /* Responsivt layout */

    @media (max-width: 700px) {
        .branding-grid,
        .colors-grid,
        .design-fields,
        .footer-options {
            grid-template-columns: 1fr;
        }

        .branding-grid {
            row-gap: 24px;
        }

        .branding-field {
            grid-row: auto;
            grid-template-rows: auto auto;
            row-gap: 12px;
        }
    }
</style>