
<script setup>
    import { useAdminPageCreate } from '~/composables/useAdminPages.js'

    definePageMeta({
        layout: 'admin',
        middleware: 'admin'
    })

    // Henter al formularlogik fra den fælles composable.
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
        <header class="page-header">
            <h1>Opret ny side</h1>
            <p>
                Opret en kladde, som du efterfølgende
                kan redigere i CMS'et.
            </p>
        </header>

        <form class="create-form"
              novalidate
              @submit.prevent="createPage">
            <!-- SIDENS TITEL -->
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

            <!-- URL / SLUG -->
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

            <!-- FEJL VED OPRETTELSE -->
            <MoleculesAlertMessage v-if="errorMessage"
                                   variant="error"
                                   role="alert">
                {{ errorMessage }}
            </MoleculesAlertMessage>

            <div class="form-actions">
                <AtomsBaseButton type="submit"
                                 variant="primary"
                                 :disabled="isSaving">
                    {{ isSaving ? 'Opretter...' : 'Opret side' }}
                </AtomsBaseButton>

                <NuxtLink to="/admin/pages"
                          class="cancel-link">
                    Annuller
                </NuxtLink>
            </div>
        </form>
    </section>
</template>

<style scoped>
    .create-page {
        width: 100%;
        max-width: 600px;
        margin: 0 auto;
        padding: var(--ui-space-lg);
    }

    .page-header {
        margin-bottom: var(--ui-space-lg);
    }

        .page-header h1 {
            margin-bottom: var(--ui-space-sm);
        }

        .page-header p {
            color: var(--ui-muted);
        }

    .create-form {
        display: flex;
        flex-direction: column;
        gap: var(--ui-space-lg);
    }

    .form-actions {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: var(--ui-space-md);
    }

    .cancel-link {
        color: var(--ui-text);
        text-decoration: underline;
    }

        .cancel-link:hover {
            opacity: 0.75;
        }
</style>
