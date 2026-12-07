
<script setup>
    import { useAdminPageCreate } from '~/composables/useAdminPages.js'

    import AdminPageHeader from '~/components/molecules/AdminPageHeader.vue'
    import AdminCard from '~/components/molecules/AdminCard.vue'

    definePageMeta({
        layout: 'admin',
        middleware: 'admin'
    })

    //  Oprettelseslogik.
    const {
        title,
        slug,
        isSaving,
        errorMessage,
        titleError,
        slugError,
        touchTitle,
        touchSlug,
        createPage
    } = useAdminPageCreate()
</script>

<template>
    <section class="create-page">

        <!-- SIDEOVERSKRIFT -->
        <AdminPageHeader title="Opret ny side"
                         description="Opret en kladde, som du efterfølgende kan redigere i CMS'et." />

        <!-- KORT -->
        <AdminCard title="Sideoplysninger">

            <form class="create-form"
                  novalidate
                  @submit.prevent="createPage">
                <!-- TITEL -->
                <MoleculesFormField id="create-title"
                                    label="Sidens titel"
                                    :error="titleError"
                                    required
                                    v-slot="{ id, describedBy, invalid }">
                    <AtomsBaseInput :id="id"
                                    v-model="title"
                                    placeholder="F.eks. Om os"
                                    :invalid="invalid"
                                    :aria-describedby="describedBy"
                                    :disabled="isSaving"
                                    maxlength="201"
                                    required
                                    @blur="touchTitle" />
                </MoleculesFormField>

                <!-- URL -->
                <MoleculesFormField id="create-slug"
                                    label="URL (slug)"
                                    hint="Brug små bogstaver, tal og bindestreger, f.eks. om-os."
                                    :error="slugError"
                                    required
                                    v-slot="{ id, describedBy, invalid }">
                    <AtomsBaseInput :id="id"
                                    v-model="slug"
                                    placeholder="om-os"
                                    :invalid="invalid"
                                    :aria-describedby="describedBy"
                                    :disabled="isSaving"
                                    maxlength="201"
                                    required
                                    @blur="touchSlug" />
                </MoleculesFormField>

                <!-- FEJLBESKED -->
                <MoleculesAlertMessage v-if="errorMessage"
                                       variant="error"
                                       role="alert">
                    {{ errorMessage }}
                </MoleculesAlertMessage>

                <!-- KNAPPER -->
                <div class="form-actions">
                    <AtomsBaseButton type="submit"
                                     variant="primary"
                                     :disabled="isSaving">
                        {{
                            isSaving
                                ? 'Opretter...'
                                : 'Opret side'
                        }}
                    </AtomsBaseButton>

                    <NuxtLink to="/admin/pages"
                              class="cancel-link">
                        Annuller
                    </NuxtLink>
                </div>
            </form>

        </AdminCard>

    </section>
</template>

<style scoped>
    .create-page {
        width: 100%;
        max-width: 650px;
        margin: 0 auto;
        padding: 18px 0 24px;
    }

    /* Kun sidens formularlayout */
    .create-form {
        display: flex;
        flex-direction: column;
        gap: var(--ui-space-lg, 24px);
    }

    .form-actions {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: var(--ui-space-md, 16px);
    }

    .cancel-link {
        color: var(--huset-text, #191919);
        font-size: 13px;
        font-weight: 750;
        text-decoration: underline;
        text-underline-offset: 3px;
    }

        .cancel-link:hover {
            opacity: .75;
        }

        .cancel-link:focus-visible {
            outline: 2px solid var(--ui-focus, #242321);
            outline-offset: 3px;
        }

    @media (max-width: 600px) {
        .create-page {
            padding-top: 8px;
        }
    }
</style>
