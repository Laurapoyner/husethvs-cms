
import {
    ref,
    reactive,
    computed,
    watch,
    nextTick
} from 'vue'

import {
    sectionLabels,
    normalizeSection,
    createSection
} from '~/utils/sectionHelpers.js'

import {
    getPageFieldErrors,
    getPageRequestError
} from '~/utils/pageValidation.js'

// ========================================
// SIDEOVERSIGT
// ========================================

export async function useAdminPagesList() {
    const {
        data: pages,
        pending,
        error,
        refresh
    } = await useFetch('/api/admin/pages', {
        default: () => []
    })

    return {
        pages,
        pending,
        error,
        refresh
    }
}

// ========================================
// OPRET NY SIDE
// ========================================

export function useAdminPageCreate() {
    const title = ref('')
    const slug = ref('')

    const isSaving = ref(false)
    const errorMessage = ref('')
    const submitted = ref(false)

    const touched = reactive({
        title: false,
        slug: false
    })

    // Kontrollerer felterne løbende
    const validation = computed(() =>
        getPageFieldErrors(title.value, slug.value)
    )

    const titleError = computed(() => {
        if (
            !submitted.value &&
            !touched.title &&
            !title.value
        ) {
            return ''
        }

        return validation.value.title
    })

    const slugError = computed(() => {
        if (
            !submitted.value &&
            !touched.slug &&
            !slug.value
        ) {
            return ''
        }

        return validation.value.slug
    })

    function touchTitle() {
        touched.title = true
    }

    function touchSlug() {
        touched.slug = true
    }

    // Fjerner tidligere fejl, når felterne ændres
    watch([title, slug], () => {
        errorMessage.value = ''
    })

    async function createPage() {
        if (isSaving.value) return

        submitted.value = true
        errorMessage.value = ''

        // Stopper før API-kaldet ved ugyldige felter
        if (
            validation.value.title ||
            validation.value.slug
        ) {
            errorMessage.value =
                'Ret de markerede felter, før du opretter siden.'
            return
        }

        isSaving.value = true

        try {
            // Opret siden og gem svaret fra API'et
            const response = await $fetch('/api/admin/pages', {
                method: 'POST',
                body: {
                    title: title.value.trim(),
                    slug: slug.value.trim()
                }
            })

            // Åbn editoren for den nyoprettede side
            await navigateTo(`/admin/pages/${response.id}`)

        } catch (error) {
            errorMessage.value =
                getPageRequestError(error, 'oprettes')
        } finally {
            isSaving.value = false
        }
    }

    return {
        title,
        slug,
        isSaving,
        errorMessage,
        titleError,
        slugError,
        touchTitle,
        touchSlug,
        createPage
    }
}

// ========================================
// REDIGER EKSISTERENDE SIDE
// ========================================

export async function useAdminPageEditor(pageId) {
    const {
        data: page,
        status,
        error
    } = await useFetch(
        `/api/admin/pages/${pageId}`
    )

    // Sideoplysninger
    const title = ref('')
    const slug = ref('')
    const showInNavigation = ref(false)

    // Moduler
    const sections = ref([])
    const expandedSections = ref([])
    const selectedSectionId = ref(null)

    // Gemning og beskeder
    const isSaving = ref(false)
    const hasUnsavedChanges = ref(false)
    const errorMessage = ref('')
    const successMessage = ref('')

    // NYT: Feltvalidering i sideeditoren
    const submitted = ref(false)

    const touched = reactive({
        title: false,
        slug: false
    })

    const validation = computed(() =>
        getPageFieldErrors(title.value, slug.value)
    )

    const titleError = computed(() => {
        if (
            !submitted.value &&
            !touched.title &&
            !title.value
        ) {
            return ''
        }

        return validation.value.title
    })

    const slugError = computed(() => {
        if (
            !submitted.value &&
            !touched.slug &&
            !slug.value
        ) {
            return ''
        }

        return validation.value.slug
    })

    function touchTitle() {
        touched.title = true
    }

    function touchSlug() {
        touched.slug = true
    }

    // ====================================
    // INDLÆSNING
    // ====================================

    watch(page, newPage => {
        if (!newPage) return

        title.value = newPage.title ?? ''
        slug.value = newPage.slug ?? ''
        showInNavigation.value =
            newPage.showInNavigation ?? false

        sections.value = (newPage.sections ?? [])
            .map(normalizeSection)

        expandedSections.value = []
        selectedSectionId.value = null

        hasUnsavedChanges.value = false
        errorMessage.value = ''
        successMessage.value = ''

        // Nulstiller validering ved indlæsning
        submitted.value = false
        touched.title = false
        touched.slug = false
    }, { immediate: true })

    // Holder øje med ændringer i sidens indhold
    watch(
        [title, slug, showInNavigation, sections],
        () => {
            hasUnsavedChanges.value = true
            successMessage.value = ''
        },
        { deep: true }
    )

    // Fjerner gamle fejl ved ændringer i felterne
    watch([title, slug], () => {
        errorMessage.value = ''
    })

    // ====================================
    // MODULHÅNDTERING
    // ====================================

    function getSectionLabel(type) {
        return sectionLabels[type] ?? type
    }

    function isSectionExpanded(id) {
        return expandedSections.value.includes(id)
    }

    function toggleSection(id) {
        if (isSectionExpanded(id)) {
            expandedSections.value =
                expandedSections.value.filter(
                    value => value !== id
                )
        } else {
            expandedSections.value.push(id)
        }

        selectedSectionId.value = id
    }

    // Klik på et modul i live preview
    function selectPreviewSection(id) {
        selectedSectionId.value = id

        if (!isSectionExpanded(id)) {
            expandedSections.value.push(id)
        }

        nextTick(() => {
            document.getElementById(
                `editor-section-${id}`
            )?.scrollIntoView({
                behavior: 'smooth',
                block: 'nearest'
            })
        })
    }

    // Tilføjer nyt modul med fælles standardværdier
    function handleSectionSelect(type) {
        if (sections.value.length >= 50) {
            errorMessage.value =
                'En side kan højst indeholde 50 moduler.'
            return
        }

        const newSection = createSection(type)

        if (!newSection) {
            errorMessage.value = 'Ukendt modultype.'
            return
        }

        sections.value.push(newSection)
        expandedSections.value.push(newSection.id)
        selectedSectionId.value = newSection.id

        errorMessage.value = ''
    }

    // Sletter et modul
    function removeSection(id) {
        sections.value = sections.value.filter(
            section => section.id !== id
        )

        expandedSections.value =
            expandedSections.value.filter(
                value => value !== id
            )

        if (selectedSectionId.value === id) {
            selectedSectionId.value = null
        }
    }

    // Flytter et modul op eller ned
    function moveSection(index, direction) {
        const target = index + direction

        if (
            target < 0 ||
            target >= sections.value.length
        ) {
            return
        }

        const moved = sections.value[index]

        sections.value.splice(index, 1)
        sections.value.splice(target, 0, moved)
    }

    // Registrerer ændringer fra drag-and-drop
    function handleReorder() {
        hasUnsavedChanges.value = true
        successMessage.value = ''
    }

    // ====================================
    // GEM SIDE
    // ====================================

    async function savePage() {
        if (isSaving.value) return

        submitted.value = true
        errorMessage.value = ''
        successMessage.value = ''

        // NYT: Valider inden gemning
        if (
            validation.value.title ||
            validation.value.slug
        ) {
            errorMessage.value =
                'Ret de markerede felter, før du gemmer siden.'
            return
        }

        isSaving.value = true

        try {
            await $fetch(
                `/api/admin/pages/${pageId}`,
                {
                    method: 'PATCH',
                    body: {
                        title: title.value.trim(),
                        slug: slug.value.trim(),
                        showInNavigation:
                            showInNavigation.value,
                        sections: sections.value
                    }
                }
            )

            hasUnsavedChanges.value = false
            successMessage.value = 'Siden er gemt!'
        } catch (error) {
            errorMessage.value =
                getPageRequestError(error, 'gemmes')
        } finally {
            isSaving.value = false
        }
    }

    // ====================================
    // TILGÆNGELIGT FOR VUE-SIDEN
    // ====================================

    return {
        page,
        status,
        error,

        title,
        slug,
        showInNavigation,

        sections,
        expandedSections,
        selectedSectionId,

        isSaving,
        hasUnsavedChanges,
        errorMessage,
        successMessage,

        // Nye valideringsfunktioner
        titleError,
        slugError,
        touchTitle,
        touchSlug,

        // Eksisterende modulfunktioner
        getSectionLabel,
        isSectionExpanded,
        toggleSection,
        selectPreviewSection,
        handleSectionSelect,
        removeSection,
        moveSection,
        handleReorder,

        savePage
    }
}
