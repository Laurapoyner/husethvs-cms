
<script setup>
    import { ref, watch, nextTick } from 'vue'

    definePageMeta({
        layout: 'admin',
        middleware: 'admin'
    })

    const route = useRoute()

    const { data: page, status, error } = await useFetch(
        `/api/admin/pages/${route.params.id}`
    )

    const title = ref('')
    const slug = ref('')
    const showInNavigation = ref(false)
    const sections = ref([])
    const expandedSections = ref([])
    const selectedSectionId = ref(null)

    const isSaving = ref(false)
    const hasUnsavedChanges = ref(false)
    const errorMessage = ref('')
    const successMessage = ref('')

    const imagePositions = [
        { value: 'left', label: 'Venstre' },
        { value: 'right', label: 'Højre' }
    ]

    // Standardåbningstider
    function createDefaultHours() {
        return [
            'Mandag',
            'Tirsdag',
            'Onsdag',
            'Torsdag',
            'Fredag',
            'Lørdag',
            'Søndag'
        ].map(name => ({
            name,
            closed: name === 'Søndag',
            open: '10:00',
            close: '17:00'
        }))
    }

    // Standardkontaktoplysninger
    function createDefaultContact() {
        return {
            storeName: '',
            address: '',
            postalCode: '',
            city: '',
            phone: '',
            email: ''
        }
    }

    // Klargør sidens data
    watch(page, newPage => {
        if (!newPage) return

        title.value = newPage.title ?? ''
        slug.value = newPage.slug ?? ''
        showInNavigation.value =
            newPage.showInNavigation ?? false

        sections.value = (newPage.sections ?? []).map(section => ({
            ...section,
            title: section.title ?? '',
            text: section.text ?? '',
            image: section.image ?? '',
            imagePosition: section.imagePosition ?? 'left',

            hours: section.hours ??
                (section.type === 'openingHours'
                    ? createDefaultHours()
                    : undefined),

            contact: {
                ...createDefaultContact(),
                ...(section.contact ?? {})
            }
        }))

        expandedSections.value = []
        selectedSectionId.value = null
        hasUnsavedChanges.value = false

    }, { immediate: true })

    // Registrér ændringer
    watch(
        [title, slug, showInNavigation, sections],
        () => {
            hasUnsavedChanges.value = true
            successMessage.value = ''
        },
        { deep: true }
    )

    function isSectionExpanded(id) {
        return expandedSections.value.includes(id)
    }

    function toggleSection(id) {
        if (isSectionExpanded(id)) {
            expandedSections.value =
                expandedSections.value.filter(item => item !== id)
        } else {
            expandedSections.value.push(id)
        }

        selectedSectionId.value = id
    }

    // Vælg modul fra live preview
    function selectPreviewSection(id) {
        selectedSectionId.value = id

        if (!isSectionExpanded(id)) {
            expandedSections.value.push(id)
        }

        nextTick(() => {
            const element = document.getElementById(
                `editor-section-${id}`
            )

            element?.scrollIntoView({
                behavior: 'smooth',
                block: 'nearest'
            })
        })
    }

    // Tilføj nyt modul
    function handleSectionSelect(type) {
        if (sections.value.length >= 50) {
            errorMessage.value =
                'En side kan højst indeholde 50 moduler.'
            return
        }

        const newSection = {
            id: crypto.randomUUID(),
            type,

            title:
                type === 'openingHours'
                    ? 'Åbningstider'
                    : type === 'contact'
                        ? 'Kontakt os'
                        : '',

            text: '',
            image: '',
            imagePosition: 'left',

            ...(type === 'openingHours'
                ? { hours: createDefaultHours() }
                : {}),

            ...(type === 'contact'
                ? { contact: createDefaultContact() }
                : {})
        }

        sections.value.push(newSection)
        expandedSections.value.push(newSection.id)
        selectedSectionId.value = newSection.id

        errorMessage.value = ''
    }

    // Slet modul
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
    }

    // Flyt modul
    function moveSection(index, direction) {
        const newIndex = index + direction

        if (
            newIndex < 0 ||
            newIndex >= sections.value.length
        ) {
            return
        }

        const moved = sections.value[index]

        sections.value.splice(index, 1)
        sections.value.splice(newIndex, 0, moved)
    }

    // Drag-and-drop
    function handleReorder() {
        hasUnsavedChanges.value = true
        successMessage.value = ''
    }

    // Modultitler
    function getSectionLabel(type) {
        const labels = {
            hero: 'Hero',
            imageText: 'Billede og tekst',
            text: 'Tekst',
            openingHours: 'Åbningstider',
            contact: 'Kontaktoplysninger'
        }

        return labels[type] ?? type
    }

    // Gem siden
    async function savePage() {
        if (isSaving.value) return

        isSaving.value = true
        errorMessage.value = ''
        successMessage.value = ''

        try {
            await $fetch(
                `/api/admin/pages/${route.params.id}`,
                {
                    method: 'PATCH',
                    body: {
                        title: title.value,
                        slug: slug.value,
                        showInNavigation: showInNavigation.value,
                        sections: sections.value
                    }
                }
            )

            hasUnsavedChanges.value = false
            successMessage.value =
                'Siden og indholdsmodulerne er gemt!'

        } catch (error) {
            const statusCode =
                error.statusCode ?? error.response?.status

            errorMessage.value =
                statusCode === 409
                    ? 'Denne URL bruges allerede af en anden side.'
                    : 'Siden kunne ikke gemmes.'

        } finally {
            isSaving.value = false
        }
    }
</script>

<template>
    <section class="edit-page">

        <!-- SIDEHEADER -->
        <header class="page-header">
            <div>
                <h1>Rediger side</h1>
                <p>
                    Rediger indhold og se ændringerne direkte.
                </p>
            </div>

            <AtomsBaseButton v-if="page"
                             variant="primary"
                             :disabled="isSaving"
                             @click="savePage">
                {{ isSaving ? 'Gemmer...' : 'Gem ændringer' }}
            </AtomsBaseButton>
        </header>

        <!-- LOADING / ERROR -->
        <p v-if="status === 'pending'">
            Henter siden...
        </p>

        <MoleculesAlertMessage v-else-if="error"
                               variant="error">
            Siden kunne ikke hentes.
        </MoleculesAlertMessage>

        <template v-else-if="page">

            <!-- BESKEDER -->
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
                    <strong>Status:</strong>
                    {{ page.status }}
                </p>
            </div>

            <!-- CMS EDITOR -->
            <div class="editor-layout">

                <!-- VENSTRE PANEL -->
                <aside class="editor-panel"
                       aria-label="Rediger indholdsmoduler">
                    <h2>Indholdsmoduler</h2>

                    <AdminSectionTypeSelector @select="handleSectionSelect" />

                    <p v-if="sections.length === 0"
                       class="empty-message">
                        Siden har endnu ingen indholdsmoduler.
                    </p>

                    <!-- MODULLISTE -->
                    <div v-for="(section, index) in sections"
                         :id="`editor-section-${section.id}`"
                         :key="section.id"
                         class="section-item"
                         :class="{
                            'section-item--selected':
                                selectedSectionId === section.id
                        }">
                        <div class="section-header">

                            <!-- Åbn / luk modul -->
                            <button type="button"
                                    class="section-toggle"
                                    :aria-expanded="
                                    isSectionExpanded(section.id)
                                "
                                    :aria-controls="
                                    `content-${section.id}`
                                "
                                    @click="toggleSection(section.id)">
                                <span class="section-index">
                                    {{ index + 1 }}.
                                </span>

                                <span class="section-label">
                                    <strong>
                                        {{
                                            getSectionLabel(
                                                section.type
                                            )
                                        }}
                                    </strong>

                                    <small v-if="section.title">
                                        {{ section.title }}
                                    </small>
                                </span>

                                <svg class="section-chevron"
                                     :class="{
                                        'section-chevron--open':
                                            isSectionExpanded(section.id)
                                    }"
                                     viewBox="0 0 24 24"
                                     aria-hidden="true"
                                     fill="none"
                                     stroke="currentColor"
                                     stroke-width="1.8"
                                     stroke-linecap="round"
                                     stroke-linejoin="round">
                                    <path d="m9 18 6-6-6-6" />
                                </svg>
                            </button>

                            <!-- GENANVENDELIGE IKONKNAPPER -->
                            <div class="section-actions">
                                <AtomsBaseIconButton icon="up"
                                                     :disabled="index === 0"
                                                     :label="
                                        `Flyt modul ${index + 1} op`
                                    "
                                                     @click.stop="
                                        moveSection(index, -1)
                                    " />

                                <AtomsBaseIconButton icon="down"
                                                     :disabled="
                                        index === sections.length - 1
                                    "
                                                     :label="
                                        `Flyt modul ${index + 1} ned`
                                    "
                                                     @click.stop="
                                        moveSection(index, 1)
                                    " />

                                <AtomsBaseIconButton icon="trash"
                                                     variant="danger"
                                                     :label="
                                        `Slet modul ${index + 1}`
                                    "
                                                     @click.stop="
                                        removeSection(section.id)
                                    " />
                            </div>
                        </div>

                        <!-- MODULINDHOLD -->
                        <div :id="`content-${section.id}`"
                             v-show="isSectionExpanded(section.id)"
                             class="section-content">

                            <!-- OVERSKRIFT:
                                 Vises først, ligesom i preview -->
                            <MoleculesFormField :id="`title-${section.id}`"
                                                label="Overskrift"
                                                v-slot="{ id, describedBy }">
                                <AtomsBaseInput :id="id"
                                                v-model="section.title"
                                                :aria-describedby="describedBy"
                                                placeholder="Indtast overskrift" />
                            </MoleculesFormField>

                            <!-- TEKST:
                                 Vises som det andet felt -->
                            <MoleculesFormField :id="`text-${section.id}`"
                                                :label="
                                    section.type === 'hero'
                                        ? 'Beskrivelse'
                                        : 'Tekst'
                                "
                                                v-slot="{ id, describedBy }">
                                <AtomsBaseTextarea :id="id"
                                                   v-model="section.text"
                                                   :aria-describedby="describedBy"
                                                   :rows="4"
                                                   placeholder="Indtast tekst" />
                            </MoleculesFormField>

                            <!-- KONTAKTOPLYSNINGER:
                                 Kommer efter overskrift og tekst -->
                            <AdminContactEditor v-if="section.type === 'contact'"
                                                :section="section" />

                            <!-- ÅBNINGSTIDER -->
                            <AdminOpeningHoursEditor v-if="
                                    section.type === 'openingHours'
                                "
                                                     :section="section" />

                            <!-- BILLEDER -->
                            <template v-if="
                                    section.type === 'hero' ||
                                    section.type === 'imageText'
                                ">
                                <AdminImagePicker v-model="section.image" />

                                <MoleculesFormField :id="`image-${section.id}`"
                                                    label="Eller indsæt billed-URL"
                                                    v-slot="{ id, describedBy }">
                                    <AtomsBaseInput :id="id"
                                                    v-model="section.image"
                                                    type="text"
                                                    :aria-describedby="describedBy"
                                                    placeholder="https://eksempel.dk/billede.jpg" />
                                </MoleculesFormField>
                            </template>

                            <!-- BILLEDE VENSTRE / HØJRE -->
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
                </aside>

                <!-- HØJRE PANEL -->
                <div class="preview-panel">
                    <div class="preview-heading">
                        <h2>Live preview</h2>
                        <span>Træk i ⠿ for at flytte</span>
                    </div>

                    <div class="preview-container">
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
                Husk at gemme ændringerne,
                inden du forlader siden.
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

    /* Sideoplysninger */
    .page-settings {
        padding: 24px;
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

    /* Editorlayout */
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

    /* Kompakte indholdsmoduler */
    .section-item {
        margin-top: 8px;
        background: var(--ui-surface, white);
        border: 1px solid var(--ui-border, #ddd);
        border-radius: var(--ui-radius-md, 8px);
        scroll-margin-top: 24px;
        overflow: hidden;
    }

    .section-item--selected {
        border-color: var(--ui-text, #303030);
        box-shadow: 0 0 0 1px var(--ui-text, #303030);
    }

    .section-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0;
        min-height: 50px;
        padding: 5px 7px;
    }

    .section-toggle {
        display: flex;
        align-items: center;
        gap: 8px;
        flex: 1 1 auto;
        min-width: 0;
        padding: 7px 4px;
        background: transparent;
        border: 0;
        border-radius: 5px;
        text-align: left;
        font: inherit;
        color: var(--ui-text, #303030);
        cursor: pointer;
    }

        .section-toggle:hover {
            background: #f6f6f6;
        }

        .section-toggle:focus-visible {
            outline: 2px solid var(--ui-focus, #2563eb);
            outline-offset: 2px;
        }

    .section-index {
        color: var(--ui-muted, #666);
        font-size: 12px;
        flex: none;
    }

    .section-label {
        min-width: 0;
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 2px;
    }

        .section-label strong {
            font-size: 13px;
            font-weight: 600;
            line-height: 1.25;
        }

        .section-label small {
            color: var(--ui-muted, #666);
            font-size: 11px;
            overflow: hidden;
            white-space: nowrap;
            text-overflow: ellipsis;
        }

    .section-chevron {
        width: 15px;
        height: 15px;
        flex: none;
        color: var(--ui-muted, #666);
        transition: transform .15s ease;
    }

    .section-chevron--open {
        transform: rotate(90deg);
    }

    .section-actions {
        display: flex;
        align-items: center;
        gap: 1px;
        flex: none;
    }

    .section-content {
        display: flex;
        flex-direction: column;
        gap: 16px;
        padding: 16px 12px 18px;
        border-top: 1px solid var(--ui-border, #eee);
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

    /* Responsivt design */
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
