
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
    const hasSaved = ref(false)

    // Registrér ændringer i SEO-felterne.
    function snapshot() {
        return JSON.stringify({
            seo: { ...seo },
            sectionSeo: sectionSeo.value
        })
    }

    // Indlæs eksisterende SEO-data.
    watch(
        page,
        value => {
            if (!value) return

            Object.assign(
                seo,
                defaults,
                value.seo || {}
            )

            // Undgå problemer med reaktive Vue-proxyer.
            sectionSeo.value = JSON.parse(
                JSON.stringify(value.sectionSeo || {})
            )

            savedSnapshot.value = snapshot()
            errorMessage.value = ''
            successMessage.value = ''
            hasSaved.value = false
        },
        { immediate: true }
    )

    const hasChanges = computed(() =>
        savedSnapshot.value !== snapshot()
    )

    // Hjemmesidens URL.
    const baseUrl = (
        useRuntimeConfig().public.siteUrl ||
        useRequestURL().origin
    ).replace(/\/+$/, '')

    // Offentlig URL til den aktuelle side.
    const publicPath = computed(() =>
        page.value?.slug === 'forside'
            ? '/'
            : `/${page.value?.slug || ''}`
    )

    const previewUrl = computed(() =>
        `${baseUrl}${publicPath.value}`
    )

    const isPublished = computed(() =>
        page.value?.status === 'published'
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

    // Kontrollér indtastede SEO-oplysninger.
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

    // Gem SEO-indstillingerne.
    async function saveSeo() {
        if (isSaving.value || !hasChanges.value) return

        errorMessage.value = ''
        successMessage.value = ''
        hasSaved.value = false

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

            // Brug de værdier, serveren faktisk har gemt.
            Object.assign(
                seo,
                defaults,
                result.seo || {}
            )

            sectionSeo.value = JSON.parse(
                JSON.stringify(result.sectionSeo || {})
            )

            savedSnapshot.value = snapshot()

            // Vis tydelig bekræftelse.
            hasSaved.value = true
            successMessage.value =
                'Alle SEO-indstillinger er gemt. Du kan fortsætte med at redigere eller gå tilbage til sider.'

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

    // Fjern den gamle succesbesked,
    // hvis brugeren begynder at redigere igen.
    watch(hasChanges, changed => {
        if (changed) {
            hasSaved.value = false
            successMessage.value = ''
        }
    })

    // Beskyt mod at forlade siden med ugemte ændringer.
    onBeforeRouteLeave(() => {
        if (!hasChanges.value) return true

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

            <NuxtLink to="/admin/pages"
                      class="back-link">
                ← Tilbage til sider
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
                    <strong>{{ previewUrl }}</strong>
                </p>

                <p v-if="!isPublished"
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

            <!-- BEKRÆFTELSE EFTER GEMNING -->
            <div v-if="hasSaved && !hasChanges"
                 class="saved-message"
                 role="status"
                 aria-live="polite">
                <span class="saved-icon" aria-hidden="true">
                    ✓
                </span>

                <div>
                    <strong>SEO-indstillingerne er gemt</strong>
                    <p>{{ successMessage }}</p>
                </div>
            </div>

            <!-- HANDLINGER -->
            <div class="actions">
                <!-- GEM -->
                <AtomsBaseButton type="submit"
                                 variant="primary"
                                 :disabled="isSaving || !hasChanges">
                    <template v-if="isSaving">
                        Gemmer...
                    </template>

                    <template v-else-if="!hasChanges && hasSaved">
                        ✓ Gemt
                    </template>

                    <template v-else>
                        Gem SEO-indstillinger
                    </template>
                </AtomsBaseButton>

                <!-- TILBAGE TIL SIDER -->
                <NuxtLink to="/admin/pages"
                          class="action-link">
                    ← Tilbage til sider
                </NuxtLink>

                <!-- REDIGER SIDE -->
                <NuxtLink :to="`/admin/pages/${pageId}`"
                          class="action-link">
                    Rediger side
                </NuxtLink>

                <!-- SE OFFENTLIG SIDE -->
                <a v-if="isPublished"
                   :href="publicPath"
                   target="_blank"
                   rel="noopener noreferrer"
                   class="action-link">
                    Se offentlig side ↗
                </a>

                <span v-else
                      class="unpublished-hint">
                    Offentlig visning er tilgængelig,
                    når siden er publiceret.
                </span>
            </div>

            <p v-if="hasChanges"
               class="unsaved-message">
                Du har ugemte ændringer.
            </p>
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

    /* Tydelig besked efter gemning. */
    .saved-message {
        display: flex;
        align-items: flex-start;
        gap: 14px;
        padding: 18px;
        border: 1px solid #c8dfd0;
        border-radius: 14px;
        background: #f0f8f2;
        color: #245c39;
    }

    .saved-icon {
        display: grid;
        place-items: center;
        width: 28px;
        height: 28px;
        flex-shrink: 0;
        border-radius: 50%;
        background: #d7eddf;
        font-weight: 700;
    }

    .saved-message strong {
        display: block;
        margin-bottom: 4px;
    }

    .saved-message p {
        margin: 0;
        font-size: 13px;
        line-height: 1.5;
    }

    .actions {
        display: flex;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
    }

    .action-link {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-height: 42px;
        padding: 10px 14px;
        border: 1px solid #dedbd3;
        border-radius: 10px;
        background: white;
        color: #191919;
        text-decoration: none;
        font-size: 13px;
        font-weight: 600;
        box-sizing: border-box;
    }

        .action-link:hover {
            background: #f6f4ef;
        }

    .unpublished-hint {
        color: #72706a;
        font-size: 12px;
    }

    .unsaved-message {
        margin: 0;
        color: #8a6418;
        font-size: 13px;
    }

    @media (max-width: 600px) {
        .seo-card {
            padding: 16px;
        }

        .actions {
            align-items: stretch;
            flex-direction: column;
        }

        .action-link {
            width: 100%;
        }
    }
</style>
