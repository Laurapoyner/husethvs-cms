
<script setup>
    import { reactive, ref, computed, watch } from 'vue'
    import { onBeforeRouteLeave } from 'vue-router'

    import AdminImagePicker from '~/components/admin/media/ImagePicker.vue'
    import SeoSectionsEditor from '~/components/admin/seo/SeoSectionsEditor.vue'
    import SeoAnalysis from '~/components/admin/seo/SeoAnalysis.vue'

    definePageMeta({
        layout: 'admin',
        middleware: 'admin'
    })

    const route = useRoute()
    const pageId = String(route.params.id)

    const { data: page, status, error } = await useFetch(
        `/api/admin/pages/${pageId}`
    )

    const defaults = {
        title: '',
        description: '',
        ogTitle: '',
        ogDescription: '',
        ogImage: '',
        noIndex: false
    }

    const seo = reactive({ ...defaults })
    const sectionSeo = ref({})

    const savedSnapshot = ref('')
    const isSaving = ref(false)
    const errorMessage = ref('')
    const successMessage = ref('')

    // Opretter et snapshot til at registrere ugemte ændringer.
    function snapshot() {
        return JSON.stringify({
            seo: { ...seo },
            sectionSeo: sectionSeo.value
        })
    }

    // Indlæser SEO-oplysninger fra MongoDB.
    watch(
        page,
        value => {
            if (!value) return

            Object.assign(
                seo,
                defaults,
                value.seo || {}
            )

            // Kopierer data uden Vue-proxyer.
            // Undgår DataCloneError fra structuredClone().
            sectionSeo.value = JSON.parse(
                JSON.stringify(value.sectionSeo || {})
            )

            savedSnapshot.value = snapshot()
            errorMessage.value = ''
            successMessage.value = ''
        },
        { immediate: true }
    )

    // Registrerer ændringer i både SEO-felter og moduler.
    const hasChanges = computed(() =>
        savedSnapshot.value !== snapshot()
    )

    // Hjemmesidens adresse.
    const baseUrl = (
        useRuntimeConfig().public.siteUrl ||
        useRequestURL().origin
    ).replace(/\/+$/, '')

    // Canonical URL og Google-preview.
    const previewUrl = computed(() =>
        `${baseUrl}${page.value?.slug === 'forside'
            ? '/'
            : '/' + (page.value?.slug || '')
        }`
    )

    const previewTitle = computed(() =>
        seo.title.trim() ||
        page.value?.title ||
        'Hjemmeside'
    )

    const previewDescription = computed(() =>
        seo.description.trim() ||
        'Der er endnu ikke skrevet en SEO-beskrivelse.'
    )

    // Validerer SEO-felterne før gemning.
    function validate() {
        if (seo.title.length > 100) {
            return 'SEO-titlen må højst være 100 tegn.'
        }

        if (seo.description.length > 300) {
            return 'Meta description må højst være 300 tegn.'
        }

        if (seo.ogTitle.length > 100) {
            return 'Delingstitlen må højst være 100 tegn.'
        }

        if (seo.ogDescription.length > 300) {
            return 'Delingsbeskrivelsen må højst være 300 tegn.'
        }

        return ''
    }

    // Gemmer alle SEO-indstillinger.
    async function saveSeo() {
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
            const result = await $fetch(
                `/api/admin/pages/${pageId}/seo`,
                {
                    method: 'PATCH',
                    body: {
                        ...seo,
                        sectionSeo: sectionSeo.value
                    }
                }
            )

            Object.assign(
                seo,
                defaults,
                result.seo
            )

            sectionSeo.value = JSON.parse(
                JSON.stringify(result.sectionSeo || {})
            )

            savedSnapshot.value = snapshot()

            successMessage.value =
                'Alle SEO-indstillinger er gemt.'

        } catch (requestError) {
            const code =
                requestError?.statusCode ??
                requestError?.response?.status

            if (code === 409) {
                errorMessage.value =
                    'Sidens moduler er blevet ændret. Genindlæs siden, før du gemmer SEO.'
            } else if (code === 401 || code === 403) {
                errorMessage.value =
                    'Du mangler administratoradgang.'
            } else {
                errorMessage.value =
                    requestError?.data?.statusMessage ||
                    'SEO-oplysningerne kunne ikke gemmes.'
            }
        } finally {
            isSaving.value = false
        }
    }

    // Advarer, hvis man forlader siden med ugemte ændringer.
    onBeforeRouteLeave(() => {
        if (!hasChanges.value) {
            return true
        }

        return window.confirm(
            'Du har SEO-ændringer, der ikke er gemt. Vil du forlade siden?'
        )
    })
</script>

<template>
    <section class="seo-page">
        <!-- HEADER -->
        <header class="seo-header">
            <div>
                <h1>SEO-indstillinger</h1>
                <p v-if="page">
                    {{ page.title }}
                </p>
            </div>

            <NuxtLink :to="`/admin/pages/${pageId}`"
                      class="back-link">
                Tilbage til sideeditor
            </NuxtLink>
        </header>

        <!-- INDLÆSNING -->
        <p v-if="status === 'pending'">
            Henter SEO-oplysninger...
        </p>

        <MoleculesAlertMessage v-else-if="error"
                               variant="error">
            Siden kunne ikke hentes.
        </MoleculesAlertMessage>

        <form v-else-if="page"
              class="seo-form"
              @submit.prevent="saveSeo">
            <!-- SØGERESULTATER -->
            <section class="seo-card">
                <h2>Google og søgemaskiner</h2>

                <p class="description">
                    Tilpas, hvordan siden beskrives
                    i søgeresultater.
                </p>

                <label for="seo-title">
                    SEO-titel
                </label>

                <input id="seo-title"
                       v-model="seo.title"
                       maxlength="100"
                       placeholder="Dametøj og herretøj | HUSET" />

                <small>
                    {{ seo.title.length }} tegn.
                    Omkring 60 tegn er en vejledende grænse.
                </small>

                <label for="seo-description">
                    Meta description
                </label>

                <textarea id="seo-description"
                          v-model="seo.description"
                          rows="4"
                          maxlength="300"
                          placeholder="Beskriv sidens indhold" />

                <small>
                    {{ seo.description.length }} tegn.
                    Omkring 160 tegn er vejledende.
                </small>

                <h3>Forhåndsvisning</h3>

                <div class="search-preview">
                    <small>{{ previewUrl }}</small>

                    <strong>{{ previewTitle }}</strong>

                    <p>{{ previewDescription }}</p>
                </div>

                <p class="description">
                    Google kan vælge andre tekster
                    end dem, du angiver her.
                </p>
            </section>

            <!-- SOCIAL DELING -->
            <section class="seo-card">
                <h2>Deling på sociale medier</h2>

                <label for="og-title">
                    Delingstitel
                </label>

                <input id="og-title"
                       v-model="seo.ogTitle"
                       maxlength="100"
                       placeholder="Brug SEO-titlen, hvis tom" />

                <label for="og-description">
                    Delingsbeskrivelse
                </label>

                <textarea id="og-description"
                          v-model="seo.ogDescription"
                          maxlength="300"
                          rows="3"
                          placeholder="Brug meta description, hvis tom" />

                <label>
                    Delingsbillede
                </label>

                <p class="description">
                    Anbefalet format omkring 1200 × 630 pixels.
                </p>

                <AdminImagePicker v-model="seo.ogImage" />

                <div class="social-preview">
                    <img v-if="seo.ogImage"
                         :src="seo.ogImage"
                         alt="" />

                    <strong>
                        {{ seo.ogTitle || previewTitle }}
                    </strong>

                    <p>
                        {{
                            seo.ogDescription ||
                            previewDescription
                        }}
                    </p>
                </div>
            </section>

            <!-- MODULERNES SEO -->
            <section class="seo-card">
                <h2>Overskrifter og billeder</h2>

                <p class="description">
                    Vælg overskriftsniveauer og
                    beskriv billederne på siden.
                </p>

                <SeoSectionsEditor v-model="sectionSeo"
                                   :sections="page.sections || []" />
            </section>

            <!-- INDEKSERING -->
            <section class="seo-card">
                <h2>Indeksering</h2>

                <label class="checkbox-line">
                    <input v-model="seo.noIndex"
                           type="checkbox" />

                    Bed søgemaskiner om ikke at indeksere siden
                </label>

                <p class="description">
                    Canonical URL:
                    <strong>
                        {{ previewUrl }}
                    </strong>
                </p>

                <p v-if="page.status !== 'published'"
                   class="draft-notice">
                    Siden er en kladde og er ikke
                    tilgængelig offentligt.
                </p>
            </section>

            <!-- SEO-ANALYSE -->
            <SeoAnalysis :page="page"
                         :seo="seo"
                         :section-seo="sectionSeo" />

            <!-- FEJLBESKED -->
            <MoleculesAlertMessage v-if="errorMessage"
                                   variant="error">
                {{ errorMessage }}
            </MoleculesAlertMessage>

            <!-- SUCCESBESKED -->
            <MoleculesAlertMessage v-if="successMessage"
                                   variant="success">
                {{ successMessage }}
            </MoleculesAlertMessage>

            <!-- GEM -->
            <div class="actions">
                <AtomsBaseButton type="submit"
                                 variant="primary"
                                 :disabled="isSaving || !hasChanges">
                    {{
                        isSaving
                            ? 'Gemmer...'
                            : 'Gem SEO-indstillinger'
                    }}
                </AtomsBaseButton>

                <span v-if="hasChanges">
                    Du har ugemte ændringer
                </span>
            </div>
        </form>
    </section>
</template>

<style scoped>
    .seo-page {
        max-width: 1000px;
        margin: 0 auto;
        padding-bottom: 48px;
    }

    .seo-header {
        display: flex;
        justify-content: space-between;
        gap: 20px;
        flex-wrap: wrap;
        margin-bottom: 28px;
    }

        .seo-header h1 {
            margin: 0 0 8px;
        }

        .seo-header p,
        .description,
        .seo-card small {
            color: #72706a;
        }

    .back-link {
        color: #191919;
        text-decoration: underline;
    }

    .seo-form {
        display: flex;
        flex-direction: column;
        gap: 20px;
    }

    .seo-card {
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding: 24px;
        border: 1px solid #dedbd3;
        border-radius: 18px;
        background: white;
    }

        .seo-card h2 {
            margin: 0;
        }

        .seo-card h3 {
            margin: 10px 0 0;
        }

        .seo-card label {
            font-size: 13px;
            font-weight: 600;
        }

        .seo-card > input,
        .seo-card > textarea {
            width: 100%;
            padding: 12px 14px;
            border: 1px solid #dedbd3;
            border-radius: 12px;
            background: white;
            color: #191919;
            font: inherit;
            box-sizing: border-box;
        }

            .seo-card > input:focus,
            .seo-card > textarea:focus {
                outline: 2px solid #242321;
                outline-offset: 1px;
            }

    .description {
        margin: 0;
        font-size: 13px;
        line-height: 1.5;
    }

    .search-preview,
    .social-preview {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 18px;
        border: 1px solid #dedbd3;
        border-radius: 12px;
        overflow-wrap: anywhere;
    }

        .search-preview strong {
            color: #1a0dab;
            font-size: 21px;
            font-weight: 400;
        }

        .search-preview p,
        .social-preview p {
            margin: 0;
            color: #555;
            font-size: 13px;
        }

        .social-preview img {
            width: 100%;
            max-height: 250px;
            object-fit: cover;
        }

    .checkbox-line {
        display: flex;
        align-items: center;
        gap: 10px;
    }

        .checkbox-line input {
            width: 18px;
            height: 18px;
        }

    .draft-notice {
        margin: 0;
        padding: 12px;
        background: #f4ecd8;
        color: #8a6418;
        border-radius: 10px;
        font-size: 13px;
    }

    .actions {
        display: flex;
        align-items: center;
        gap: 16px;
        flex-wrap: wrap;
    }

        .actions span {
            font-size: 13px;
            color: #8a6418;
        }

    @media (max-width: 600px) {
        .seo-card {
            padding: 16px;
        }
    }
</style>
