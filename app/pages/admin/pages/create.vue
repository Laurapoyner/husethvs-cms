<script setup>
import { ref } from 'vue'

definePageMeta({
    layout: 'admin',
    middleware: 'admin'
})

const title = ref('')
const slug = ref('')
const errorMessage = ref('')
const isSaving = ref(false)

// Beholder det eksisterende POST-API og redirect til sideoversigten.
async function createPage() {
    if (isSaving.value) return

    errorMessage.value = ''
    isSaving.value = true

    try {
        await $fetch('/api/admin/pages', {
            method: 'POST',
            body: {
                title: title.value,
                slug: slug.value
            }
        })

        await navigateTo('/admin/pages')
    } catch (error) {
        const statusCode = error.statusCode ?? error.response?.status
        errorMessage.value = statusCode === 409
            ? 'Denne URL findes allerede.'
            : 'Siden kunne ikke oprettes.'
    } finally {
        isSaving.value = false
    }
}
</script>

<template>
    <section class="create-page">
        <header class="page-header">
            <h1>Opret ny side</h1>
            <p>Opret en kladde, som du efterfølgende kan redigere i CMS'et.</p>
        </header>

        <form class="create-form" @submit.prevent="createPage">
            <MoleculesFormField
                id="create-title"
                label="Sidens titel"
                required
                v-slot="{ id, describedBy }"
            >
                <AtomsBaseInput
                    :id="id"
                    v-model="title"
                    placeholder="F.eks. Om os"
                    :aria-describedby="describedBy"
                    required
                />
            </MoleculesFormField>

            <MoleculesFormField
                id="create-slug"
                label="URL (slug)"
                hint="Brug små bogstaver, tal og bindestreger, f.eks. om-os."
                required
                v-slot="{ id, describedBy }"
            >
                <AtomsBaseInput
                    :id="id"
                    v-model="slug"
                    placeholder="om-os"
                    :aria-describedby="describedBy"
                    pattern="[a-z0-9-]+"
                    required
                />
            </MoleculesFormField>

            <MoleculesAlertMessage v-if="errorMessage" variant="error">
                {{ errorMessage }}
            </MoleculesAlertMessage>

            <div class="form-actions">
                <AtomsBaseButton type="submit" :disabled="isSaving">
                    {{ isSaving ? 'Opretter...' : 'Opret side' }}
                </AtomsBaseButton>

                <NuxtLink to="/admin/pages" class="cancel-link">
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
