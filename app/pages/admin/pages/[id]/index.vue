
<script setup>
    import { onMounted, onBeforeUnmount } from 'vue'
    import { onBeforeRouteLeave } from 'vue-router'

    import AdminSectionTypeSelector from '~/components/admin/sections/SectionTypeSelector.vue'
    import AdminSectionFields from '~/components/admin/sections/SectionFields.vue'
    import AdminPagePreview from '~/components/admin/preview/PagePreview.vue'
    import AdminPagePublication from '~/components/admin/pages/PagePublication.vue'

    import { useAdminPageEditor } from '~/composables/useAdminPages.js'

    definePageMeta({
        layout: 'admin',
        middleware: 'admin'
    })

    const route = useRoute()

    const {
        page,
        status,
        error,

        title,
        slug,
        showInNavigation,

        sections,
        selectedSectionId,

        isSaving,
        hasUnsavedChanges,
        errorMessage,
        successMessage,

        titleError,
        slugError,
        touchTitle,
        touchSlug,

        isSectionExpanded,
        toggleSection,
        selectPreviewSection,
        handleSectionSelect,
        removeSection,
        moveSection,
        handleReorder,
        getSectionLabel,
        savePage
    } = await useAdminPageEditor(route.params.id)

    // =====================================
    // ADVARSEL OM UGEMTE ÆNDRINGER
    // =====================================

    // Browserens egen advarsel ved genindlæsning
    // eller lukning af fanen.
    function warnBeforeUnload(event) {
        if (!hasUnsavedChanges.value) return

        event.preventDefault()
        event.returnValue = ''
    }

    onMounted(() => {
        window.addEventListener(
            'beforeunload',
            warnBeforeUnload
        )
    })

    onBeforeUnmount(() => {
        window.removeEventListener(
            'beforeunload',
            warnBeforeUnload
        )
    })

    // Advarsel ved navigation internt i Nuxt.
    onBeforeRouteLeave(() => {
        if (!hasUnsavedChanges.value) {
            return true
        }

        return window.confirm(
            'Du har ændringer, der ikke er gemt. Vil du forlade siden?'
        )
    })

    // =====================================
    // PUBLICERING
    // =====================================

    // Opdaterer den indlæste sides status efter
    // en vellykket publicering eller afpublicering.
    function updatePublicationStatus(newStatus) {
        if (!page.value) return

        page.value.status = newStatus
    }
</script>

<template>
    <section class="edit-page">
        <!-- HEADER -->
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
                {{
                    isSaving
                        ? 'Gemmer...'
                        : 'Gem ændringer'
                }}
            </AtomsBaseButton>
        </header>

        <!-- INDLÆSNING -->
        <p v-if="status === 'pending'">
            Henter siden...
        </p>

        <MoleculesAlertMessage v-else-if="error"
                               variant="error">
            Siden kunne ikke hentes.
        </MoleculesAlertMessage>

        <template v-else-if="page">
            <!-- UGEMTE ÆNDRINGER -->
            <p v-if="hasUnsavedChanges"
               class="unsaved-message">
                Du har ændringer, der ikke er gemt.
            </p>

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

            <!-- SIDEOPLYSNINGER -->
            <div class="page-settings">
                <h2>Sideoplysninger</h2>

                <div class="settings-grid">
                    <!-- TITEL -->
                    <MoleculesFormField id="page-title"
                                        label="Sidens titel"
                                        :error="titleError"
                                        required
                                        v-slot="{ id, describedBy, invalid }">
                        <AtomsBaseInput :id="id"
                                        v-model="title"
                                        :invalid="invalid"
                                        :aria-describedby="describedBy"
                                        :disabled="isSaving"
                                        maxlength="201"
                                        required
                                        @blur="touchTitle" />
                    </MoleculesFormField>

                    <!-- URL -->
                    <MoleculesFormField id="page-slug"
                                        label="URL (slug)"
                                        hint="Brug små bogstaver, tal og bindestreger, f.eks. om-os."
                                        :error="slugError"
                                        required
                                        v-slot="{ id, describedBy, invalid }">
                        <AtomsBaseInput :id="id"
                                        v-model="slug"
                                        :invalid="invalid"
                                        :aria-describedby="describedBy"
                                        :disabled="isSaving"
                                        maxlength="201"
                                        required
                                        @blur="touchSlug" />
                    </MoleculesFormField>
                </div>

                <label class="checkbox-label">
                    <AtomsBaseCheckbox v-model="showInNavigation" />

                    Vis siden i navigationen
                </label>
            </div>

            <!-- NY PUBLICERINGSKOMPONENT -->
            <AdminPagePublication :page-id="String(route.params.id)"
                                  :status="page.status"
                                  :slug="slug"
                                  :has-unsaved-changes="hasUnsavedChanges"
                                  @update:status="updatePublicationStatus" />

            <!-- SIDEEDITOR -->
            <div class="editor-layout">
                <!-- REDIGERING AF MODULER -->
                <aside class="editor-panel">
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
                            <button type="button"
                                    class="section-toggle"
                                    :aria-expanded="
                                    isSectionExpanded(section.id)
                                "
                                    :aria-controls="`content-${section.id}`"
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

                                <svg viewBox="0 0 24 24"
                                     class="section-chevron"
                                     :class="{
                                        'section-chevron--open':
                                            isSectionExpanded(section.id)
                                    }"
                                     aria-hidden="true"
                                     fill="none"
                                     stroke="currentColor"
                                     stroke-width="1.8"
                                     stroke-linecap="round"
                                     stroke-linejoin="round">
                                    <path d="m9 18 6-6-6-6" />
                                </svg>
                            </button>

                            <!-- FLYT OG SLET -->
                            <div class="section-actions">
                                <AtomsBaseIconButton icon="up"
                                                     :disabled="index === 0"
                                                     :label="`Flyt modul ${index + 1} op`"
                                                     @click.stop="moveSection(index, -1)" />

                                <AtomsBaseIconButton icon="down"
                                                     :disabled="
                                        index === sections.length - 1
                                    "
                                                     :label="`Flyt modul ${index + 1} ned`"
                                                     @click.stop="moveSection(index, 1)" />

                                <AtomsBaseIconButton icon="trash"
                                                     variant="danger"
                                                     :label="`Slet modul ${index + 1}`"
                                                     @click.stop="removeSection(section.id)" />
                            </div>
                        </div>

                        <!-- INDHOLD I MODUL -->
                        <div :id="`content-${section.id}`"
                             v-show="isSectionExpanded(section.id)"
                             class="section-content">
                            <AdminSectionFields :section="section" />
                        </div>
                    </div>
                </aside>

                <!-- LIVE PREVIEW -->
                <div class="preview-panel">
                    <div class="preview-heading">
                        <h2>Live preview</h2>

                        <span>
                            Træk i ⠿ for at flytte moduler
                        </span>
                    </div>

                    <div class="preview-container">
                        <AdminPagePreview v-model:sections="sections"
                                          :selected-id="selectedSectionId"
                                          @select="selectPreviewSection"
                                          @reorder="handleReorder" />

                        <p v-if="sections.length === 0"
                           class="empty-message">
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

    .editor-layout {
        display: grid;
        grid-template-columns: minmax(320px, 1fr) minmax(0, 3fr);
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
        min-height: 50px;
        gap: 0;
        padding: 5px 7px;
    }

    .section-toggle {
        display: flex;
        align-items: center;
        gap: 8px;
        flex: 1;
        min-width: 0;
        padding: 7px 4px;
        background: transparent;
        border: 0;
        border-radius: 5px;
        color: var(--ui-text, #303030);
        text-align: left;
        font: inherit;
        cursor: pointer;
    }

        .section-toggle:hover {
            background: #f6f6f6;
        }

        .section-toggle:focus-visible {
            outline: 2px solid #2563eb;
            outline-offset: 2px;
        }

    .section-index {
        flex: none;
        color: #777;
        font-size: 12px;
    }

    .section-label {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
    }

        .section-label strong {
            font-size: 13px;
        }

        .section-label small {
            overflow: hidden;
            color: #666;
            font-size: 11px;
            text-overflow: ellipsis;
            white-space: nowrap;
        }

    .section-chevron {
        flex: none;
        width: 15px;
        height: 15px;
        color: #666;
        transition: transform .15s ease;
    }

    .section-chevron--open {
        transform: rotate(90deg);
    }

    .section-actions {
        display: flex;
        align-items: center;
        gap: 1px;
    }

    .section-content {
        padding: 16px 12px 18px;
        border-top: 1px solid var(--ui-border, #eee);
    }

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
            font-size: 12px;
            color: #666;
        }

    .preview-container {
        min-height: 300px;
        overflow: hidden;
        background: white;
        border: 1px solid var(--ui-border, #ddd);
        border-radius: 8px;
    }

    .empty-message {
        padding: 24px;
        color: #666;
        text-align: center;
    }

    .unsaved-message {
        padding: 12px 16px;
        margin-bottom: 20px;
        background: #fff8e5;
        border: 1px solid #e8d39c;
        border-radius: 8px;
        color: #745600;
    }

    .save-hint {
        margin-top: 24px;
    }

    @media (max-width: 1499px) {
        .editor-layout {
            grid-template-columns: minmax(300px, 1fr) minmax(0, 2fr);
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

        .preview-heading {
            align-items: flex-start;
            flex-direction: column;
        }
    }
</style>
