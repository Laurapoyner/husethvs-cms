
<script setup>
    import { ref, watch } from 'vue'

    definePageMeta({
        layout: 'admin',
        middleware: 'admin'
    })

    // Henter siden fra MongoDB
    const route = useRoute()

    const { data: page, status, error } = await useFetch(
        `/api/admin/pages/${route.params.id}`
    )

    // Sidens oplysninger
    const title = ref('')
    const slug = ref('')
    const showInNavigation = ref(false)

    // Indholdsmodulerne og deres rækkefølge
    const sections = ref([])

    // Accordion og valgt modul
    const expandedSections = ref([])
    const selectedSectionId = ref(null)

    // Status for gemning
    const isSaving = ref(false)
    const hasUnsavedChanges = ref(false)
    const errorMessage = ref('')
    const successMessage = ref('')

    // Valgmuligheder til billedplacering
    const imagePositions = [
        { value: 'left', label: 'Venstre' },
        { value: 'right', label: 'Højre' }
    ]

    // Udfylder editoren med data fra MongoDB
    watch(page, (newPage) => {
        if (!newPage) return

        title.value = newPage.title ?? ''
        slug.value = newPage.slug ?? ''
        showInNavigation.value = newPage.showInNavigation ?? false

        sections.value = (newPage.sections ?? []).map(section => ({
            ...section,
            title: section.title ?? '',
            text: section.text ?? '',
            image: section.image ?? '',
            imagePosition: section.imagePosition ?? 'left'
        }))

        expandedSections.value = []
        selectedSectionId.value = null
        hasUnsavedChanges.value = false
    }, { immediate: true })

    // Registrerer ændringer i sideoplysninger og moduler
    watch(
        [title, slug, showInNavigation, sections],
        () => {
            hasUnsavedChanges.value = true
            successMessage.value = ''
        },
        { deep: true }
    )

    // Åbner eller lukker et modul
    function toggleSection(id) {
        if (expandedSections.value.includes(id)) {
            expandedSections.value = expandedSections.value.filter(
                sectionId => sectionId !== id
            )
        } else {
            expandedSections.value.push(id)
        }
    }

    function isSectionExpanded(id) {
        return expandedSections.value.includes(id)
    }

    // Klik på preview åbner modulet i editoren
    function selectPreviewSection(id) {
        selectedSectionId.value = id

        if (!expandedSections.value.includes(id)) {
            expandedSections.value.push(id)
        }
    }

    // Tilføjer et nyt indholdsmodul
    function handleSectionSelect(type) {
        if (sections.value.length >= 50) {
            errorMessage.value =
                'En side kan højst indeholde 50 moduler.'
            return
        }

        const newSection = {
            id: crypto.randomUUID(),
            type,
            title: '',
            text: '',
            image: '',
            imagePosition: 'left'
        }

        sections.value.push(newSection)

        expandedSections.value.push(newSection.id)
        selectedSectionId.value = newSection.id

        errorMessage.value = ''
        hasUnsavedChanges.value = true
    }

    // Sletter et modul
    function removeSection(id) {
        sections.value = sections.value.filter(
            section => section.id !== id
        )

        expandedSections.value = expandedSections.value.filter(
            sectionId => sectionId !== id
        )

        if (selectedSectionId.value === id) {
            selectedSectionId.value = null
        }

        hasUnsavedChanges.value = true
    }

    // Flytter et modul med op/ned-knapperne
    function moveSection(index, direction) {
        const newIndex = index + direction

        if (newIndex < 0 || newIndex >= sections.value.length) {
            return
        }

        const movedSection = sections.value[index]

        sections.value.splice(index, 1)
        sections.value.splice(newIndex, 0, movedSection)

        hasUnsavedChanges.value = true
    }

    // Modtager en ændret rækkefølge fra drag-and-drop
    function handleReorder() {
        hasUnsavedChanges.value = true
        successMessage.value = ''
    }

    // Viser læsbare modulnavne
    function getSectionLabel(type) {
        const labels = {
            hero: 'Hero',
            imageText: 'Billede og tekst',
            text: 'Tekst'
        }

        return labels[type] ?? type
    }

    // Gemmer siden og rækkefølgen i MongoDB
    async function savePage() {
        if (isSaving.value) return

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

                    // Arrayets rækkefølge gemmes i MongoDB
                    sections: sections.value
                }
            })

            hasUnsavedChanges.value = false
            successMessage.value =
                'Siden og indholdsmodulerne er gemt!'
        } catch (error) {
            const statusCode =
                error.statusCode ?? error.response?.status

            errorMessage.value = statusCode === 409
                ? 'Denne URL bruges allerede af en anden side.'
                : 'Siden kunne ikke gemmes.'
        } finally {
            isSaving.value = false
        }
    }
</script>

<template>
    <section class="edit-page">

        <!-- Overskrift og gem-knap -->
        <header class="page-header">
            <div>
                <h1>Rediger side</h1>
                <p>
                    Rediger indholdet og flyt moduler
                    direkte i forhåndsvisningen.
                </p>
            </div>

            <AtomsBaseButton v-if="page"
                             variant="primary"
                             :disabled="isSaving"
                             @click="savePage">
                {{ isSaving ? 'Gemmer...' : 'Gem ændringer' }}
            </AtomsBaseButton>
        </header>

        <p v-if="status === 'pending'">
            Henter siden...
        </p>

        <MoleculesAlertMessage v-else-if="error"
                               variant="error">
            Siden kunne ikke hentes.
        </MoleculesAlertMessage>

        <template v-else-if="page">

            <!-- Besked om ændringer -->
            <p v-if="hasUnsavedChanges"
               class="unsaved-message"
               role="status">
                Du har ændringer, der ikke er gemt.
            </p>

            <MoleculesAlertMessage v-if="errorMessage"
                                   variant="error">
                {{ errorMessage }}
            </MoleculesAlertMessage>

            <MoleculesAlertMessage v-if="successMessage"
                                   variant="success">
                {{ successMessage }}
            </MoleculesAlertMessage>

            <!-- SIDEOPLYSNINGER -->
            <div class="page-settings">
                <h2>Sideoplysninger</h2>

                <div class="settings-grid">

                    <MoleculesFormField id="page-title"
                                        label="Sidens titel"
                                        required
                                        v-slot="{ id, describedBy }">
                        <AtomsBaseInput :id="id"
                                        v-model="title"
                                        :aria-describedby="describedBy"
                                        required />
                    </MoleculesFormField>

                    <MoleculesFormField id="page-slug"
                                        label="URL (slug)"
                                        required
                                        v-slot="{ id, describedBy }">
                        <AtomsBaseInput :id="id"
                                        v-model="slug"
                                        :aria-describedby="describedBy"
                                        required />
                    </MoleculesFormField>
                </div>

                <label class="checkbox-label">
                    <AtomsBaseCheckbox v-model="showInNavigation" />
                    Vis siden i navigationen
                </label>

                <p class="page-status">
                    <strong>Status:</strong> {{ page.status }}
                </p>
            </div>

            <div class="editor-layout">

                <!-- VENSTRE: EDITOR -->
                <div class="editor-panel">
                    <h2>Indholdsmoduler</h2>

                    <AdminSectionTypeSelector @select="handleSectionSelect" />

                    <p v-if="sections.length === 0"
                       class="empty-message">
                        Siden har endnu ingen indholdsmoduler.
                    </p>

                    <div v-for="(section, index) in sections"
                         :key="section.id"
                         class="section-item"
                         :class="{
                            'section-item--selected':
                                selectedSectionId === section.id
                        }">
                        <div class="section-header">

                            <!-- Åbn eller luk modulet -->
                            <button type="button"
                                    class="section-toggle"
                                    :aria-expanded="isSectionExpanded(section.id)"
                                    :aria-controls="`content-${section.id}`"
                                    @click="toggleSection(section.id)">
                                <span>
                                    {{ index + 1 }}.
                                    {{ getSectionLabel(section.type) }}
                                </span>

                                <span aria-hidden="true">
                                    {{ isSectionExpanded(section.id) ? '⌄' : '›' }}
                                </span>
                            </button>

                            <div class="section-actions">

                                <!-- Beholder knapperne som alternativ -->
                                <AtomsBaseButton variant="secondary"
                                                 :disabled="index === 0"
                                                 :aria-label="`Flyt modul ${index + 1} op`"
                                                 @click="moveSection(index, -1)">
                                    ↑
                                </AtomsBaseButton>

                                <AtomsBaseButton variant="secondary"
                                                 :disabled="index === sections.length - 1"
                                                 :aria-label="`Flyt modul ${index + 1} ned`"
                                                 @click="moveSection(index, 1)">
                                    ↓
                                </AtomsBaseButton>

                                <AtomsBaseButton variant="danger"
                                                 @click="removeSection(section.id)">
                                    Slet
                                </AtomsBaseButton>
                            </div>
                        </div>

                        <!-- Felter til modulets indhold -->
                        <div :id="`content-${section.id}`"
                             v-show="isSectionExpanded(section.id)"
                             class="section-content">

                            <MoleculesFormField :id="`title-${section.id}`"
                                                label="Overskrift"
                                                v-slot="{ id, describedBy }">
                                <AtomsBaseInput :id="id"
                                                v-model="section.title"
                                                :aria-describedby="describedBy"
                                                placeholder="Indtast overskrift" />
                            </MoleculesFormField>

                            <MoleculesFormField :id="`text-${section.id}`"
                                                :label="section.type === 'hero'
                                    ? 'Beskrivelse'
                                    : 'Tekst'"
                                                v-slot="{ id, describedBy }">
                                <AtomsBaseTextarea :id="id"
                                                   v-model="section.text"
                                                   :aria-describedby="describedBy"
                                                   :rows="4"
                                                   placeholder="Indtast tekst" />
                            </MoleculesFormField>

                            <!-- Billedfelt til Hero og Billede og tekst -->
                            <template v-if="section.type === 'hero' ||
                                      section.type === 'imageText'">
                                <MoleculesFormField :id="`image-${section.id}`"
                                                    label="Billed-URL"
                                                    v-slot="{ id, describedBy }">
                                    <AtomsBaseInput :id="id"
                                                    v-model="section.image"
                                                    type="url"
                                                    :aria-describedby="describedBy"
                                                    placeholder="https://eksempel.dk/billede.jpg" />
                                </MoleculesFormField>

                                <img v-if="section.image"
                                     :src="section.image"
                                     alt="Forhåndsvisning af billede"
                                     class="image-thumbnail" />
                            </template>

                            <!-- Billedplacering -->
                            <MoleculesFormField v-if="section.type === 'imageText'"
                                                :id="`position-${section.id}`"
                                                label="Billedplacering"
                                                v-slot="{ id, describedBy }">
                                <AtomsBaseSelect :id="id"
                                                 v-model="section.imagePosition"
                                                 :options="imagePositions"
                                                 :aria-describedby="describedBy" />
                            </MoleculesFormField>

                        </div>
                    </div>
                </div>

                <!-- HØJRE: DRAG-AND-DROP PREVIEW -->
                <div class="preview-panel">
                    <div class="preview-heading">
                        <h2>Live preview</h2>
                        <span>Træk i ⠿ for at flytte</span>
                    </div>

                    <div class="preview-container">

                        <!-- Synkroniserer rækkefølgen med editoren -->
                        <AdminPagePreview v-model:sections="sections"
                                          :selected-id="selectedSectionId"
                                          @select="selectPreviewSection"
                                          @reorder="handleReorder" />

                        <p v-if="sections.length === 0"
                           class="empty-preview">
                            Tilføj et indholdsmodul for at se resultatet.
                        </p>
                    </div>
                </div>
            </div>

            <p class="save-hint">
                Husk at gemme ændringerne, inden du forlader siden.
            </p>
        </template>
    </section>
</template>

<style scoped>
    .edit-page {
        width: 100%;
        max-width: 1800px;
        margin: 0 auto;
        padding: var(--ui-space-lg, 24px);
        box-sizing: border-box;
    }

    .page-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-wrap: wrap;
        gap: 20px;
        margin-bottom: 24px;
    }

        .page-header h1 {
            margin: 0;
        }

        .page-header p,
        .page-status,
        .save-hint {
            color: var(--ui-muted, #666);
        }

    /* Sidens grundoplysninger */
    .page-settings {
        padding: var(--ui-space-lg, 24px);
        margin-bottom: 24px;
        background: var(--ui-surface, white);
        border: 1px solid var(--ui-border, #ddd);
        border-radius: var(--ui-radius-md, 8px);
    }

        .page-settings h2 {
            margin-top: 0;
        }

    .settings-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 20px;
    }

    .checkbox-label {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-top: 20px;
    }

    .page-status {
        margin-bottom: 0;
    }

    /* 20 % editor / 80 % preview */
    .editor-layout {
        display: grid;
        grid-template-columns: minmax(300px, 1fr) minmax(0, 4fr);
        gap: 24px;
        align-items: start;
    }

    .editor-panel,
    .preview-panel {
        min-width: 0;
    }

        .editor-panel h2,
        .preview-panel h2 {
            margin-top: 0;
        }

    /* Accordion */
    .section-item {
        padding: 16px;
        margin-top: 12px;
        background: var(--ui-surface, white);
        border: 1px solid var(--ui-border, #ddd);
        border-radius: var(--ui-radius-md, 8px);
    }

    .section-item--selected {
        border-color: var(--color-primary, #222);
        box-shadow: 0 0 0 2px var(--color-primary, #222);
    }

    .section-header {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
    }

    .section-toggle {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex: 1;
        min-width: 0;
        padding: 8px;
        background: transparent;
        border: 0;
        font: inherit;
        font-weight: 600;
        text-align: left;
        cursor: pointer;
    }

        .section-toggle:hover {
            background: #f5f5f5;
        }

    .section-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
    }

    .section-content {
        display: flex;
        flex-direction: column;
        gap: 18px;
        padding-top: 20px;
        margin-top: 12px;
        border-top: 1px solid var(--ui-border, #ddd);
    }

    .image-thumbnail {
        max-width: 200px;
        max-height: 140px;
        object-fit: contain;
        margin-top: 8px;
    }

    /* Live preview */
    .preview-panel {
        position: sticky;
        top: 24px;
    }

    .preview-heading {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
    }

        .preview-heading span {
            font-size: 13px;
            color: var(--ui-muted, #666);
        }

    .preview-container {
        min-height: 300px;
        overflow: hidden;
        background: var(--ui-surface, white);
        border: 1px solid var(--ui-border, #ddd);
        border-radius: var(--ui-radius-md, 8px);
    }

    .empty-preview,
    .empty-message {
        padding: 24px;
        text-align: center;
        color: var(--ui-muted, #666);
    }

    .unsaved-message {
        padding: 12px 16px;
        margin-bottom: 20px;
        background: #fff8e5;
        border: 1px solid #e8d39c;
        border-radius: var(--ui-radius-md, 8px);
        color: #745600;
    }

    .save-hint {
        margin-top: 24px;
    }

    /* Responsive */
    @media (max-width: 1499px) {
        .editor-layout {
            grid-template-columns: minmax(280px, 1fr) minmax(0, 2fr);
        }
    }

    @media (max-width: 1000px) {
        .editor-layout {
            grid-template-columns: 1fr;
        }

        .preview-panel {
            position: static;
        }
    }

    @media (max-width: 600px) {
        .edit-page {
            padding: 12px;
        }

        .settings-grid {
            grid-template-columns: 1fr;
        }
    }
</style>
