
<script setup>
    import { reactive, ref, computed, watch } from 'vue'
    import { onBeforeRouteLeave } from 'vue-router'

    import AdminImagePicker from '~/components/admin/media/ImagePicker.vue'
    import SeoSectionsEditor from '~/components/admin/seo/SeoSectionsEditor.vue'
    import SeoAnalysis from '~/components/admin/seo/SeoAnalysis.vue'

    import AdminPageHeader from '~/components/molecules/AdminPageHeader.vue'
    import AdminCard from '~/components/molecules/AdminCard.vue'
    import FormField from '~/components/molecules/FormField.vue'
    import AlertMessage from '~/components/molecules/AlertMessage.vue'
    import AdminFormActions from '~/components/molecules/AdminFormActions.vue'

    import BaseInput from '~/components/atoms/BaseInput.vue'
    import BaseTextarea from '~/components/atoms/BaseTextarea.vue'
    import BaseCheckbox from '~/components/atoms/BaseCheckbox.vue'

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

    // Indlæs sidens SEO-data.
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

            // Brug de værdier, serveren har gemt.
            Object.assign(
                seo,
                defaults,
                result.seo || {}
            )

            sectionSeo.value = JSON.parse(
                JSON.stringify(result.sectionSeo || {})
            )

            savedSnapshot.value = snapshot()

            // Registrér en gennemført gemning.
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

    // Nulstil gemmestatus ved redigering.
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

        <!-- OVERSKRIFT -->
        <AdminPageHeader :title="page?.title
        ? `SEO – ${page.title}`
        : 'SEO-indstillinger'"
                         description="Administrer sidens synlighed på søgemaskiner og sociale medier."
                         back-to="/admin/pages"
                         back-label="Gå tilbage" />

        <!-- INDLÆSNING -->
        <p v-if="status === 'pending'">
            Henter SEO-oplysninger...
        </p>

        <AlertMessage v-else-if="error"
                      variant="error">

            Siden kunne ikke hentes.

        </AlertMessage>

        <form v-else-if="page"
              class="seo-form"
              @submit.prevent="saveSeo">

            <!-- GOOGLE OG SØGEMASKINER -->
            <AdminCard title="Overskrifter og billeder"
                       description="Tilpas sidens overskrifter og billedbeskrivelser for søgemaskiner og skærmlæsere.">

                <div class="card-fields">

                    <FormField id="seo-title"
                               label="SEO-titel"
                               :hint="`${seo.title.length} tegn. Omkring 60 tegn er en vejledende grænse.`"
                               v-slot="{ id, describedBy }">

                        <BaseInput :id="id"
                                   v-model="seo.title"
                                   maxlength="100"
                                   placeholder="Sidens titel | Virksomhedsnavn"
                                   :aria-describedby="describedBy" />

                    </FormField>

                    <FormField id="seo-description"
                               label="Meta description"
                               :hint="`${seo.description.length} tegn. Omkring 160 tegn er vejledende.`"
                               v-slot="{ id, describedBy }">

                        <BaseTextarea :id="id"
                                      v-model="seo.description"
                                      rows="4"
                                      maxlength="300"
                                      placeholder="Beskriv sidens indhold"
                                      :aria-describedby="describedBy" />

                    </FormField>

                    <!-- GOOGLE-FORHÅNDSVISNING -->
                    <h3 class="subheading">
                        Forhåndsvisning
                    </h3>

                    <div class="search-preview">

                        <small>
                            {{ previewUrl }}
                        </small>

                        <strong>
                            {{ previewTitle }}
                        </strong>

                        <p>
                            {{ previewDescription }}
                        </p>

                    </div>

                    <p class="description">

                        Google kan vælge andre tekster
                        end dem, du angiver her.

                    </p>

                </div>

            </AdminCard>

            <!-- SOCIAL DELING -->
            <AdminCard title="Deling på sociale medier">

                <div class="card-fields">

                    <FormField id="og-title"
                               label="Delingstitel">

                        <BaseInput id="og-title"
                                   v-model="seo.ogTitle"
                                   maxlength="100"
                                   placeholder="Brug SEO-titlen, hvis tom" />

                    </FormField>

                    <FormField id="og-description"
                               label="Delingsbeskrivelse">

                        <BaseTextarea id="og-description"
                                      v-model="seo.ogDescription"
                                      maxlength="300"
                                      rows="3"
                                      placeholder="Brug meta description, hvis tom" />

                    </FormField>

                    <!-- DELINGSBILLEDE -->
                    <div class="image-field">

                        <h3 class="field-heading">
                            Delingsbillede
                        </h3>

                        <p class="description">

                            Anbefalet format omkring
                            1200 × 630 pixels.

                        </p>

                        <AdminImagePicker v-model="seo.ogImage" />

                    </div>

                    <!-- FORHÅNDSVISNING AF DELING -->
                    <h3 class="subheading">
                        Forhåndsvisning
                    </h3>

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

                </div>

            </AdminCard>

            <!-- MODULERNES SEO -->
            <AdminCard title="Overskrifter og billeder"
                       description="Vælg overskriftsniveauer og beskriv billederne på siden.">

                <SeoSectionsEditor v-model="sectionSeo"
                                   :sections="page.sections || []" />

            </AdminCard>

            <!-- INDEKSERING -->
            <AdminCard title="Indeksering">

                <div class="card-fields">

                    <label class="checkbox-line">

                        <BaseCheckbox v-model="seo.noIndex" />

                        Bed søgemaskiner om ikke at indeksere siden

                    </label>

                    <p class="description canonical-url">

                        Canonical URL:

                        <strong>
                            {{ previewUrl }}
                        </strong>

                    </p>

                    <p v-if="!isPublished"
                       class="draft-notice">

                        Siden er en kladde og er ikke
                        tilgængelig offentligt.

                    </p>

                </div>

            </AdminCard>

            <!-- SEO-ANALYSE -->
            <SeoAnalysis :page="page"
                         :seo="seo"
                         :section-seo="sectionSeo" />

            <!-- NAVIGATION -->
            <div class="navigation-actions">

                <NuxtLink :to="`/admin/pages/${pageId}`"
                          class="dashboard-link dashboard-link--secondary">

                    Rediger side

                </NuxtLink>

                <a v-if="isPublished"
                   :href="publicPath"
                   target="_blank"
                   rel="noopener noreferrer"
                   class="dashboard-link dashboard-link--secondary">

                    Se offentlig side ↗

                </a>

                <span v-else
                      class="unpublished-hint">

                    Offentlig visning er tilgængelig,
                    når siden er publiceret.

                </span>

            </div>

            <!-- GEMMEHANDLINGER -->
            <AdminFormActions :saving="isSaving"
                              :disabled="!hasChanges"
                              :dirty="hasChanges"
                              :saved="hasSaved && !hasChanges"
                              sticky>

                <template v-if="errorMessage" #feedback>

                    <AlertMessage variant="error">

                        {{ errorMessage }}

                    </AlertMessage>

                </template>

            </AdminFormActions>

        </form>

    </section>
</template>

<style scoped>
    .seo-page {
        max-width: 1000px;
        margin: 0 auto;
        padding-bottom: 48px;
    }

    .seo-form {
        display: flex;
        flex-direction: column;
        gap: 20px;
    }

    .card-fields {
        display: flex;
        flex-direction: column;
        gap: 18px;
    }

    .description {
        margin: 0;
        color: var(--huset-muted, #72706a);
        font-size: 13px;
        line-height: 1.5;
    }

    .subheading {
        margin: 4px 0 0;
        font-size: 16px;
    }

    /* Delingsbillede */

    .image-field {
        display: flex;
        flex-direction: column;
        gap: 10px;
    }

    .field-heading {
        margin: 0;
        font-size: 13px;
        font-weight: 600;
    }

    /* Forhåndsvisning */

    .search-preview,
    .social-preview {
        display: flex;
        flex-direction: column;
        gap: 8px;
        min-width: 0;
        padding: 18px;
        border: 1px solid var(--huset-border, #dedbd3);
        border-radius: var(--huset-radius-control, 12px);
        background: var(--huset-surface, #fff);
        overflow-wrap: anywhere;
    }

        .search-preview small {
            color: var(--huset-muted, #72706a);
            font-size: 12px;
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
            line-height: 1.5;
        }

        .social-preview img {
            display: block;
            width: 100%;
            max-height: 250px;
            object-fit: cover;
            border-radius: 8px;
        }

    /* Indeksering */

    .checkbox-line {
        display: flex;
        align-items: center;
        gap: 10px;
        cursor: pointer;
        font-size: 13px;
        line-height: 1.5;
    }

        .checkbox-line input {
            flex-shrink: 0;
        }

    .canonical-url {
        overflow-wrap: anywhere;
    }

    .draft-notice {
        margin: 0;
        padding: 12px;
        background: #f4ecd8;
        color: #8a6418;
        border-radius: 10px;
        font-size: 13px;
        line-height: 1.5;
    }

    /* Navigation */

    .navigation-actions {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 12px;
    }

    .unpublished-hint {
        color: var(--huset-muted, #72706a);
        font-size: 12px;
        line-height: 1.5;
    }

    /* Responsivt layout */

    @media (max-width: 600px) {
        .seo-page {
            padding-bottom: 28px;
        }

        .seo-form {
            gap: 16px;
        }

        .card-fields {
            gap: 14px;
        }

        .search-preview,
        .social-preview {
            padding: 14px;
        }

            .search-preview strong {
                font-size: 18px;
            }

        .navigation-actions {
            gap: 8px;
        }

            .navigation-actions .dashboard-link {
                flex: 1;
                text-align: center;
            }

        .unpublished-hint {
            flex-basis: 100%;
        }
    }
</style>
