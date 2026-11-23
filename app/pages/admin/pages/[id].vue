
<script setup>
    import { ref, watch } from 'vue'

    definePageMeta({
        layout: 'admin',
        middleware: 'admin'
    })

    // Henter sidens ID fra URL'en
    const route = useRoute()

    // Henter siden fra MongoDB
    const { data: page, status, error } = await useFetch(
        `/api/admin/pages/${route.params.id}`
    )

    // Redigerbare sideoplysninger
    const title = ref('')
    const slug = ref('')
    const showInNavigation = ref(false)

    // Sidens indholdsmoduler
    const sections = ref([])

    // Status for gemmefunktionen
    const isSaving = ref(false)
    const errorMessage = ref('')
    const successMessage = ref('')

    // Udfylder formularen med data fra MongoDB
    watch(page, (newPage) => {
        if (!newPage) return

        title.value = newPage.title ?? ''
        slug.value = newPage.slug ?? ''
        showInNavigation.value = newPage.showInNavigation ?? false

        sections.value = (newPage.sections ?? []).map(section => ({
            ...section,
            image: section.image ?? '',
            imagePosition: section.imagePosition ?? 'left'
        }))
    }, { immediate: true })

    // Gemmer siden og modulerne i MongoDB
    async function savePage() {
        isSaving.value = true
        errorMessage.value = ''
        successMessage.value = ''

        try {
            await $fetch(`/api/admin/pages/${route.params.id}`, {
                method: 'PATCH',
                body: {
                    title: title.value,
                    slug: slug.value,
                    showInNavigation: showInNavigation.value,
                    sections: sections.value
                }
            })

            successMessage.value = 'Siden og indholdsmodulerne er gemt!'
        } catch (error) {
            const statusCode = error.statusCode ?? error.response?.status

            errorMessage.value = statusCode === 409
                ? 'Denne URL bruges allerede af en anden side.'
                : 'Siden kunne ikke gemmes.'
        } finally {
            isSaving.value = false
        }
    }

    // Opretter et nyt indholdsmodul
    function handleSectionSelect(type) {
        const newSection = {
            id: crypto.randomUUID(),
            type,
            title: '',
            text: '',
            image: '',
            imagePosition: 'left'
        }

        sections.value.push(newSection)
        successMessage.value = ''
    }

    // Sletter et indholdsmodul fra listen
    function removeSection(id) {
        sections.value = sections.value.filter(
            section => section.id !== id
        )

        successMessage.value = ''
    }

    // Flytter et modul op eller ned
    function moveSection(index, direction) {
        const newIndex = index + direction

        // Kontrollerer at den nye placering findes
        if (newIndex < 0 || newIndex >= sections.value.length) {
            return
        }

        // Bytter de to modulers placeringer
        const movedSection = sections.value[index]

        sections.value.splice(index, 1)
        sections.value.splice(newIndex, 0, movedSection)

        successMessage.value = ''
    }
</script>

<template>
    <section class="edit-page">
        <h1>Rediger side</h1>

        <p v-if="status === 'pending'">
            Henter siden...
        </p>

        <p v-else-if="error" role="alert">
            Siden kunne ikke hentes.
        </p>

        <template v-else-if="page">

            <!-- Sidens oplysninger -->
            <form class="edit-form" @submit.prevent="savePage">
                <label for="title">Sidens titel</label>
                <input id="title"
                       v-model="title"
                       type="text"
                       required />

                <label for="slug">URL (slug)</label>
                <input id="slug"
                       v-model="slug"
                       type="text"
                       required />

                <label class="checkbox-label">
                    <input v-model="showInNavigation"
                           type="checkbox" />
                    Vis siden i navigationen
                </label>

                <p>
                    <strong>Status:</strong> {{ page.status }}
                </p>

                <p v-if="errorMessage" role="alert">
                    {{ errorMessage }}
                </p>

                <p v-if="successMessage" role="status">
                    {{ successMessage }}
                </p>

                <button type="submit" :disabled="isSaving">
                    {{ isSaving ? 'Gemmer...' : 'Gem ændringer' }}
                </button>
            </form>

            <!-- Vælg indholdsmodul -->
            <AdminSectionTypeSelector @select="handleSectionSelect" />

            <!-- Sidens indholdsmoduler -->
            <div v-if="sections.length" class="sections-list">
                <h2>Sidens indholdsmoduler</h2>

                <div v-for="(section, index) in sections"
                     :key="section.id"
                     class="section-item">
                    <div class="section-header">
                        <strong>
                            {{ index + 1 }}. {{ section.type }}
                        </strong>

                        <!-- Knapper til rækkefølge og sletning -->
                        <div class="section-actions">
                            <button type="button"
                                    :disabled="index === 0"
                                    @click="moveSection(index, -1)">
                                ↑ Op
                            </button>

                            <button type="button"
                                    :disabled="index === sections.length - 1"
                                    @click="moveSection(index, 1)">
                                ↓ Ned
                            </button>

                            <button type="button"
                                    class="delete-button"
                                    @click="removeSection(section.id)">
                                Slet
                            </button>
                        </div>
                    </div>

                    <input v-model="section.title"
                           type="text"
                           placeholder="Overskrift" />

                    <textarea v-model="section.text"
                              placeholder="Indhold"
                              rows="4" />
                </div>

                <p class="save-hint">
                    Husk at klikke på "Gem ændringer" øverst
                    for at gemme rækkefølge og sletninger.
                </p>
            </div>
        </template>
    </section>
</template>

<style scoped>
    .edit-page {
        max-width: 1000px;
        margin: 0 auto;
    }

    .edit-form {
        display: flex;
        flex-direction: column;
        gap: var(--spacing-medium);
    }

        .edit-form input,
        .edit-form button {
            padding: 12px;
            font: inherit;
        }

        .edit-form button {
            background: var(--color-primary);
            color: white;
            border: none;
            cursor: pointer;
        }

    .checkbox-label {
        display: flex;
        align-items: center;
        gap: var(--spacing-small);
    }

        .checkbox-label input {
            width: auto;
        }

    .sections-list {
        margin-top: var(--spacing-large);
    }

    .section-item {
        display: flex;
        flex-direction: column;
        gap: var(--spacing-medium);
        padding: var(--spacing-large);
        margin-bottom: var(--spacing-medium);
        border: 1px solid #ddd;
        border-radius: 8px;
        background: white;
    }

    .section-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-wrap: wrap;
        gap: var(--spacing-medium);
    }

    .section-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
    }

        .section-actions button {
            padding: 8px 12px;
            font: inherit;
            cursor: pointer;
        }

            .section-actions button:disabled {
                opacity: 0.4;
                cursor: not-allowed;
            }

        .section-actions .delete-button {
            background: #b42318;
            color: white;
            border: none;
        }

    .section-item input,
    .section-item textarea {
        padding: 12px;
        font: inherit;
    }

    .save-hint {
        font-size: 14px;
        color: #666;
    }
</style>
